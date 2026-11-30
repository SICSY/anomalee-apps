"use no memo";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { sceneState, triggerCupStir } from "@/lib/sceneState";
import { clamp, lerp } from "@/lib/utils";

useGLTF.preload("/models/CUP.glb");

// ─── LIQUID VERTEX SHADER ───────────────────────────────────────────────────
const liquidVertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec3 vLocalPos;
  varying vec3 vWorldPos;

  uniform float uTime;
  uniform float uStir;
  uniform vec2 uTilt;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Height normalized 0 (bottom) -> 1 (top)
    float h = clamp((pos.y + 0.76) / 1.52, 0.0, 1.0);
    // Slosh mask: only the central body moves, rim stays fixed
    float sloshMask = smoothstep(0.1, 0.9, h) * (1.0 - smoothstep(0.92, 1.0, h));
    pos.y += (pos.x * uTilt.x + pos.z * uTilt.y) * 0.055 * sloshMask;

    vLocalPos = pos;
    vWorldPos = (modelMatrix * vec4(pos, 1.0)).xyz;
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);

    gl_Position = projectionMatrix * mvPosition;
  }
`;

// ─── LIQUID FRAGMENT SHADER ──────────────────────────────────────────────────
// Smooth matcha-on-milk gradient — no jagged edges
const liquidFragmentShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec3 vLocalPos;

  uniform float uTime;
  uniform float uStir;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uFoamColor;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.07 + vec2(1.9, 8.3);
      a *= 0.48;
    }
    return v;
  }

  void main() {
    float h = clamp((vLocalPos.y + 0.76) / 1.52, 0.0, 1.0);
    float angle = atan(vLocalPos.z, vLocalPos.x);

    // ── Organic swirl boundary between milk (bottom) and matcha (top)
    float speed = uTime * (0.22 + uStir * 1.1);
    vec2 cloudUv = vec2(angle * 1.8 + speed * 0.35, h * 3.6 - uTime * 0.06);
    float cloud = fbm(cloudUv);
    float detail = fbm(cloudUv * 2.1 + vec2(2.7, -uTime * 0.1));

    // Wide smooth transition zone — smoothstep range = 0.32 (was 0.40 total, still smooth)
    float transitionWidth = 0.28 + uStir * 0.12;
    float boundary = 0.46 + (cloud - 0.5) * (0.28 + uStir * 0.14) + (detail - 0.5) * 0.12;
    // KEY FIX: wider smoothstep = no jagged pixelated boundary
    float mixFactor = smoothstep(boundary - transitionWidth, boundary + transitionWidth, h);

    vec3 color = mix(uSecondary, uPrimary, mixFactor);

    // ── Thin bright translucency line exactly at boundary (looks like real drink)
    float boundaryGlow = smoothstep(0.0, 0.08, transitionWidth - abs(h - boundary));
    color += uFoamColor * boundaryGlow * 0.18;

    // ── Foam band near rim
    float foamBand = smoothstep(0.86, 1.0, h + (detail - 0.5) * 0.05);
    color = mix(color, uFoamColor, foamBand * 0.72);

    // ── Studio lighting: single warm key from above-right + dark base
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    vec3 keyDir = normalize(vec3(0.6, 1.2, 0.5));
    float diff = max(dot(normal, keyDir), 0.0) * 0.42 + 0.6;

    // Fresnel (SSS-like) for translucent liquid edge glow
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.2);
    vec3 finalColor = color * diff;
    // Add green-tinted SSS rim where matcha is
    finalColor += mix(vec3(0.0), uPrimary, mixFactor) * fresnel * 0.35;

    // Dark the base slightly (liquid is denser at bottom)
    finalColor *= 0.88 + 0.14 * h;

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

// ─── FOAM VERTEX SHADER ──────────────────────────────────────────────────────
const foamVertexShader = `
  varying vec2 vUv;
  varying vec3 vLocalPos;

  uniform float uTime;
  uniform float uStir;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float dist = length(pos.xy) / 0.79;
    float centerMask = 1.0 - smoothstep(0.55, 1.0, dist);
    float angle = atan(pos.y, pos.x);
    pos.z += sin(angle * 3.0 - uTime * (3.0 + uStir * 5.0) + dist * 7.0) * (0.006 + uStir * 0.016) * centerMask;
    vLocalPos = pos;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// ─── FOAM FRAGMENT SHADER ────────────────────────────────────────────────────
const foamFragmentShader = `
  varying vec2 vUv;
  varying vec3 vLocalPos;

  uniform float uTime;
  uniform float uStir;
  uniform vec3 uFoamColor;
  uniform vec3 uPrimary;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec2 centered = vUv - 0.5;
    float r = length(centered) * 2.0;
    float angle = atan(centered.y, centered.x);

    float swirl = sin(r * 10.0 - uTime * (1.2 + uStir * 3.5) + angle * 2.0) * 0.5 + 0.5;
    float microBubbles = noise(centered * 32.0 + vec2(uTime * 0.2, -uTime * 0.15));
    float coarseBubbles = noise(centered * 9.0 - vec2(uTime * 0.08));

    vec3 color = mix(uPrimary, uFoamColor, 0.5 + swirl * 0.28 + microBubbles * 0.18 + coarseBubbles * 0.12);
    // Rim shadow to blend with cup wall
    float rim = smoothstep(0.78, 1.0, r);
    color = mix(color, uPrimary * 0.88, rim * 0.5);

    gl_FragColor = vec4(color, 1.0);
  }
`;

// ─── STEAM VERTEX SHADER ─────────────────────────────────────────────────────
const steamVertexShader = `
  attribute float aOffset;
  attribute float aSpeed;
  attribute float aAngle;
  attribute float aSize;
  uniform float uTime;
  varying float vAlpha;
  varying float vProgress;

  void main() {
    float progress = fract(aOffset + uTime * aSpeed * 0.18);
    // Curl upwards with gentle horizontal drift
    float px = sin(aAngle + progress * 2.8) * (0.08 + progress * 0.22);
    float py = 0.52 + progress * 1.65;
    float pz = cos(aAngle * 1.3 + progress * 1.8) * (0.06 + progress * 0.18);

    vProgress = progress;
    // Fade in then fade out
    float fadeIn  = smoothstep(0.0, 0.18, progress);
    float fadeOut = smoothstep(1.0, 0.65, progress);
    vAlpha = fadeIn * fadeOut * 0.38;

    vec4 mvPos = modelViewMatrix * vec4(px, py, pz, 1.0);
    float pointSize = aSize * (1.4 + progress * 1.2) * (300.0 / -mvPos.z);
    gl_PointSize = clamp(pointSize, 1.5, 48.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const steamFragmentShader = `
  uniform vec3 uColor;
  varying float vAlpha;
  varying float vProgress;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float disk = 1.0 - smoothstep(0.3, 0.5, d);
    float alpha = disk * vAlpha;
    if (alpha < 0.004) discard;
    // Warm-white steam tinted with slight color
    vec3 color = mix(uColor, vec3(1.0), 0.6 + vProgress * 0.3);
    gl_FragColor = vec4(color, alpha);
  }
`;

// ─── ICE CUBE CONFIG ─────────────────────────────────────────────────────────
type IceCubeConfig = {
  basePos: [number, number, number];
  baseRot: [number, number, number];
  size: number;
  speed: number;
  phase: number;
  orbitRadius: number;
};

const iceCubesConfig: IceCubeConfig[] = [
  { basePos: [0.28, 0.48, 0.18], baseRot: [0.25, 0.4, 0.12], size: 0.25, speed: 1.25, phase: 0.0, orbitRadius: 0.34 },
  { basePos: [-0.24, 0.51, -0.16], baseRot: [-0.32, 0.22, 0.48], size: 0.23, speed: 1.05, phase: 1.3, orbitRadius: 0.29 },
  { basePos: [0.06, 0.44, -0.32], baseRot: [0.15, -0.45, 0.25], size: 0.22, speed: 1.4, phase: 2.5, orbitRadius: 0.33 },
  { basePos: [-0.3, 0.46, 0.22], baseRot: [0.42, 0.12, -0.28], size: 0.24, speed: 1.15, phase: 3.8, orbitRadius: 0.36 },
  { basePos: [0.02, 0.55, 0.04], baseRot: [-0.18, 0.72, 0.34], size: 0.21, speed: 1.5, phase: 4.9, orbitRadius: 0.11 },
];

// ─── COMPONENT ───────────────────────────────────────────────────────────────
export function Cup({ reducedMotion, mobile }: { reducedMotion: boolean; mobile: boolean }) {
  const { scene } = useGLTF("/models/CUP.glb");
  const groupRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Group>(null);
  const iceRefs = useRef<(THREE.Mesh | null)[]>([]);
  const strawRef = useRef<THREE.Mesh>(null);
  const dropletsRef = useRef<THREE.InstancedMesh>(null);
  const steamRef = useRef<THREE.Points>(null);

  // ── Clear PET cup — depthWrite: false so ice/liquid always visible inside
  const cupMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#ffffff"),
        roughness: 0.04,
        metalness: 0.0,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        reflectivity: 1,
        ior: 1.49,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        side: THREE.FrontSide,
        envMapIntensity: 3.2,
      }),
    [],
  );

  // ── Ice: physical transmission (looks like real clear ice)
  const iceMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#ddf5ff"),
        roughness: 0.04,
        metalness: 0.0,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        ior: 1.31,
        transparent: true,
        opacity: 0.68,
        envMapIntensity: 2.8,
      }),
    [],
  );

  // Water droplet: custom GLSL — refraction distortion + specular caustic, no white
  const dropletMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uBgColor: { value: new THREE.Color(sceneState.liquidSecondary) },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPos;
          varying vec3 vWorldNormal;
          void main() {
            vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
            vec4 mvPos = viewMatrix * worldPos;
            vNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);
            vWorldNormal = normalize((modelMatrix * instanceMatrix * vec4(normal, 0.0)).xyz);
            vViewPos = -mvPos.xyz;
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          varying vec3 vNormal;
          varying vec3 vViewPos;
          varying vec3 vWorldNormal;
          uniform float uTime;
          uniform vec3 uBgColor;

          void main() {
            vec3 n  = normalize(vNormal);
            vec3 v  = normalize(vViewPos);

            // Fresnel — edge is more reflective/opaque, center clear
            float ndotv  = max(dot(n, v), 0.0);
            float fresnel = pow(1.0 - ndotv, 4.2);

            // Key light spec (single warm highlight simulating spotlight)
            vec3 keyDir = normalize(vec3(0.65, 1.0, 0.5));
            vec3 h      = normalize(keyDir + v);
            float spec  = pow(max(dot(n, h), 0.0), 220.0) * 1.8;

            // Rim/backlight spec (matcha green)
            vec3 rimDir = normalize(vec3(-0.5, 0.4, -0.8));
            vec3 hr     = normalize(rimDir + v);
            float specRim = pow(max(dot(n, hr), 0.0), 90.0) * 0.5;

            // Base: near-invisible tinted by what's behind (liquid color)
            // Refraction distortion tint — slightly shifts toward drink color at center
            vec3 refrColor = uBgColor * (0.55 + fresnel * 0.3);

            // Water caustic shimmer (micro-pattern on interior)
            float caustic = sin(n.x * 18.0 + uTime * 1.2) * sin(n.y * 14.0 - uTime * 0.9) * 0.5 + 0.5;
            caustic = pow(caustic, 3.0) * 0.18;

            // Compose: mostly transparent, edge frost ring, top specular dot
            float alpha = fresnel * 0.7 + spec * 0.6 + specRim * 0.3 + caustic * 0.15;
            alpha = clamp(alpha, 0.0, 0.92);

            vec3 color = mix(refrColor, vec3(1.0), fresnel * 0.25);
            color += vec3(1.0, 0.98, 0.96) * spec;           // warm white key spec
            color += vec3(0.7, 0.9, 0.6) * specRim;          // green rim spec
            color += refrColor * caustic;

            if (alpha < 0.015) discard;
            gl_FragColor = vec4(color, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
      }),
    [],
  );

  const liquidUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uStir: { value: 0.2 },
      uTilt: { value: new THREE.Vector2(0, 0) },
      uPrimary: { value: new THREE.Color(sceneState.liquidPrimary) },
      uSecondary: { value: new THREE.Color(sceneState.liquidSecondary) },
      uFoamColor: { value: new THREE.Color(sceneState.foamColor) },
    }),
    [],
  );

  const foamUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uStir: { value: 0.2 },
      uFoamColor: { value: new THREE.Color(sceneState.foamColor) },
      uPrimary: { value: new THREE.Color(sceneState.liquidPrimary) },
    }),
    [],
  );

  // ── Steam particles
  const steamCount = mobile ? 0 : 60;
  const steamGeo = useMemo(() => {
    if (steamCount === 0) return null;
    const geo = new THREE.BufferGeometry();
    const offsets = new Float32Array(steamCount);
    const speeds = new Float32Array(steamCount);
    const angles = new Float32Array(steamCount);
    const sizes = new Float32Array(steamCount);
    let seed = 77;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < steamCount; i++) {
      offsets[i] = rand();
      speeds[i] = 0.6 + rand() * 0.8;
      angles[i] = rand() * Math.PI * 2;
      sizes[i] = 1.8 + rand() * 2.4;
    }
    // Dummy position (shader drives actual position)
    geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(steamCount * 3), 3));
    geo.setAttribute("aOffset", new THREE.Float32BufferAttribute(offsets, 1));
    geo.setAttribute("aSpeed", new THREE.Float32BufferAttribute(speeds, 1));
    geo.setAttribute("aAngle", new THREE.Float32BufferAttribute(angles, 1));
    geo.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
    return geo;
  }, [steamCount]);

  const steamMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color("#b8d9b0") },
        },
        vertexShader: steamVertexShader,
        fragmentShader: steamFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  const targetPrimary = useMemo(() => new THREE.Color(), []);
  const targetSecondary = useMemo(() => new THREE.Color(), []);
  const targetFoam = useMemo(() => new THREE.Color(), []);

  const dropletData = useMemo(() => {
    const count = mobile ? 32 : 56;
    const items: { angle: number; y: number; scale: number; speed: number }[] = [];
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i += 1) {
      items.push({
        angle: rand() * Math.PI * 2,
        y: -0.9 + rand() * 1.4,
        scale: 0.01 + rand() * 0.015,
        speed: 0.012 + rand() * 0.02,
      });
    }
    return items;
  }, [mobile]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  const model = useMemo(() => {
    const clone = scene.clone(true);

    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = cupMaterial;
        child.renderOrder = 3;
        child.castShadow = true;
        child.receiveShadow = false;
      }
    });

    return clone;
  }, [scene, cupMaterial]);

  useEffect(() => {
    return () => {
      cupMaterial.dispose();
      iceMaterial.dispose();
      dropletMaterial.dispose();
      steamMaterial.dispose();
      steamGeo?.dispose();
    };
  }, [cupMaterial, iceMaterial, dropletMaterial, steamMaterial, steamGeo]);

  const shaderRefs = useRef({
    liquidUniforms,
    foamUniforms,
    dropletMaterial,
    steamMaterial,
  });

  useEffect(() => {
    shaderRefs.current = {
      liquidUniforms,
      foamUniforms,
      dropletMaterial,
      steamMaterial,
    };
  }, [liquidUniforms, foamUniforms, dropletMaterial, steamMaterial]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    const inner = innerRef.current;

    if (!group || !inner) {
      return;
    }

    const time = state.clock.elapsedTime;
    const smoothing = 1 - Math.exp(-delta * 6.8);
    const colorSmoothing = 1 - Math.exp(-delta * 3.2);
    const motionFactor = reducedMotion ? 0 : 1;
    const velocityTilt = clamp(sceneState.velocity * 0.00004, -0.2, 0.2);

    sceneState.stirEnergy = Math.max(0.08, sceneState.stirEnergy * Math.exp(-delta * 0.95));
    sceneState.iceImpulse = Math.max(0, sceneState.iceImpulse * Math.exp(-delta * 1.4));

    if (!sceneState.isDragging) {
      sceneState.dragRotX = lerp(sceneState.dragRotX, 0, 1 - Math.exp(-delta * 1.8));
      sceneState.dragRotY = lerp(sceneState.dragRotY, 0, 1 - Math.exp(-delta * 1.1));
    }

    group.position.x = lerp(group.position.x, sceneState.x, smoothing);
    group.position.y = lerp(group.position.y, sceneState.y, smoothing);
    group.position.z = lerp(group.position.z, sceneState.z, smoothing);
    group.scale.setScalar(lerp(group.scale.x, sceneState.scale, smoothing));

    const targetRotationX =
      sceneState.rotX +
      sceneState.pointerY * 0.12 * motionFactor +
      sceneState.dragRotX * motionFactor;
    const targetRotationY =
      sceneState.rotY +
      sceneState.pointerX * 0.18 * motionFactor +
      sceneState.dragRotY * motionFactor;
    const targetRotationZ = sceneState.rotZ + velocityTilt * motionFactor;

    group.rotation.x = lerp(group.rotation.x, targetRotationX, smoothing);
    group.rotation.y = lerp(group.rotation.y, targetRotationY, smoothing);
    group.rotation.z = lerp(group.rotation.z, targetRotationZ, smoothing);

    if (reducedMotion) {
      inner.position.y = 0;
      inner.rotation.set(0, 0, 0);
    } else {
      inner.position.y = Math.sin(time * 0.95) * 0.035;
      inner.rotation.y = Math.sin(time * 0.38) * 0.06;
      inner.rotation.z = Math.cos(time * 0.52) * 0.015;
    }

    targetPrimary.set(sceneState.liquidPrimary);
    targetSecondary.set(sceneState.liquidSecondary);
    targetFoam.set(sceneState.foamColor);

    const {
      liquidUniforms: lu,
      foamUniforms: fu,
      dropletMaterial: dropMat,
      steamMaterial: stMat,
    } = shaderRefs.current;

    lu.uTime.value = time;
    lu.uStir.value = lerp(lu.uStir.value, sceneState.stirEnergy, smoothing);
    lu.uTilt.value.x = lerp(
      lu.uTilt.value.x,
      sceneState.pointerX * 0.5 + velocityTilt * 2.2,
      smoothing,
    );
    lu.uTilt.value.y = lerp(
      lu.uTilt.value.y,
      sceneState.pointerY * 0.5,
      smoothing,
    );
    lu.uPrimary.value.lerp(targetPrimary, colorSmoothing);
    lu.uSecondary.value.lerp(targetSecondary, colorSmoothing);
    lu.uFoamColor.value.lerp(targetFoam, colorSmoothing);

    fu.uTime.value = time;
    fu.uStir.value = lu.uStir.value;
    fu.uFoamColor.value.lerp(targetFoam, colorSmoothing);
    fu.uPrimary.value.lerp(targetPrimary, colorSmoothing);

    // Droplet material: update time + tint by drink secondary (what shows through)
    if ((dropMat as THREE.ShaderMaterial).uniforms) {
      const dm = dropMat as THREE.ShaderMaterial;
      dm.uniforms.uTime.value = time;
      (dm.uniforms.uBgColor.value as THREE.Color).lerp(targetSecondary, colorSmoothing * 0.4);
    }

    // Steam
    if (stMat.uniforms) {
      stMat.uniforms.uTime.value = time;
      // Tint steam based on drink
      (stMat.uniforms.uColor.value as THREE.Color).lerp(targetPrimary, 0.04);
    }

    if (!reducedMotion) {
      const stir = sceneState.stirEnergy;
      const impulse = sceneState.iceImpulse;

      iceRefs.current.forEach((mesh, idx) => {
        if (!mesh) return;
        const cfg = iceCubesConfig[idx];
        const bob = Math.sin(time * cfg.speed + cfg.phase) * (0.022 + impulse * 0.04);
        const orbitAngle = Math.atan2(cfg.basePos[2], cfg.basePos[0]) + time * (0.1 + stir * 0.6);
        const r = cfg.orbitRadius * (1 + Math.sin(time * 1.4 + cfg.phase) * 0.04);

        mesh.position.x = Math.cos(orbitAngle) * r;
        mesh.position.z = Math.sin(orbitAngle) * r;
        mesh.position.y = cfg.basePos[1] + bob;

        mesh.rotation.x = cfg.baseRot[0] + Math.sin(time * 0.9 + cfg.phase) * (0.12 + impulse * 0.25);
        mesh.rotation.y = cfg.baseRot[1] + time * (0.15 + stir * 0.42);
        mesh.rotation.z = cfg.baseRot[2] + Math.cos(time * 1.1 + cfg.phase) * (0.12 + impulse * 0.25);
      });

      if (strawRef.current) {
        strawRef.current.rotation.z = -0.2 + Math.sin(time * 1.2) * 0.012 + impulse * 0.025 * Math.sin(time * 7);
      }
    }

    if (dropletsRef.current) {
      dropletData.forEach((d, idx) => {
        const slide = reducedMotion ? 0 : (time * d.speed) % 0.3;
        const y = d.y - slide;
        const t = clamp((y + 1.0) / 1.55, 0, 1);
        const wallR = lerp(0.615, 0.855, t);
        const x = Math.cos(d.angle) * wallR;
        const z = Math.sin(d.angle) * wallR;

        dummy.position.set(x, y, z);
        dummy.lookAt(x * 2, y, z * 2);
        dummy.scale.set(d.scale, d.scale * 1.28, d.scale * 0.55);
        dummy.updateMatrix();
        dropletsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      dropletsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[sceneState.x, sceneState.y, sceneState.z]}
      scale={sceneState.scale}
    >
      <group
        ref={innerRef}
        onClick={(e) => {
          e.stopPropagation();
          triggerCupStir(1.1);
        }}
      >
        {/* ── Layered Liquid Body (openEnded=true — zero cap conflict) */}
        <mesh position={[0, -0.26, 0]} renderOrder={1} castShadow>
          <cylinderGeometry args={[0.79, 0.555, 1.52, 80, 48, true]} />
          <shaderMaterial
            vertexShader={liquidVertexShader}
            fragmentShader={liquidFragmentShader}
            uniforms={liquidUniforms}
          />
        </mesh>

        {/* ── Bottom cap */}
        <mesh position={[0, -1.02, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={1}>
          <circleGeometry args={[0.555, 48]} />
          <meshBasicMaterial color={sceneState.liquidSecondary} />
        </mesh>

        {/* ── Foam Surface */}
        <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <circleGeometry args={[0.79, 64]} />
          <shaderMaterial
            vertexShader={foamVertexShader}
            fragmentShader={foamFragmentShader}
            uniforms={foamUniforms}
          />
        </mesh>

        {/* ── Ice Cubes */}
        {iceCubesConfig.map((cube, index) => (
          <RoundedBox
            key={index}
            ref={(el) => {
              iceRefs.current[index] = el;
            }}
            args={[cube.size, cube.size, cube.size]}
            radius={0.048}
            smoothness={4}
            position={cube.basePos}
            rotation={cube.baseRot}
            renderOrder={2}
          >
            <primitive object={iceMaterial} attach="material" />
          </RoundedBox>
        ))}

        {/* ── Straw */}
        <mesh ref={strawRef} position={[0.27, 0.72, 0.08]} rotation={[0.08, 0, -0.2]} renderOrder={2} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 2.18, 20]} />
          <meshStandardMaterial color="#c87d55" roughness={0.38} metalness={0.18} />
        </mesh>

        {/* ── Outer PET Cup Shell */}
        <primitive object={model} />

        {/* ── Condensation Droplets */}
        <instancedMesh
          ref={dropletsRef}
          args={[undefined, undefined, dropletData.length]}
          material={dropletMaterial}
          renderOrder={4}
        >
          <sphereGeometry args={[1, 10, 10]} />
        </instancedMesh>

        {/* ── Rising Steam (desktop only) */}
        {steamGeo && (
          <points ref={steamRef} geometry={steamGeo} material={steamMaterial} renderOrder={5} />
        )}
      </group>
    </group>
  );
}
