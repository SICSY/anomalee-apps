"use no memo";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState, setHoverFocus } from "@/lib/sceneState";
import { updatePointerRepulsion } from "@/lib/pointerRepulsion";
import { lerp } from "@/lib/utils";

// ─── VOLUMETRIC SPOTLIGHT BEAM ───────────────────────────────────────────────
// Soft additive light cone shining from the overhead key spotlight onto the cup
const beamVert = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const beamFrag = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;

  uniform float uTime;
  uniform vec3 uColor;
  uniform float uIntensity;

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
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);

    // Soft fresnel fade so cone edges never look like hard geometry
    float edgeFade = pow(abs(dot(n, v)), 1.9);

    // Vertical attenuation: brighter near top source, soft fade at floor
    float verticalFade = smoothstep(0.0, 0.38, vUv.y) * smoothstep(1.0, 0.72, vUv.y);

    // Subtle drifting dust/mist streaks inside the light shaft
    float streak1 = noise(vec2(vUv.x * 7.0 + uTime * 0.06, vUv.y * 2.5 - uTime * 0.09));
    float streak2 = noise(vec2(vUv.x * 13.0 - uTime * 0.04, vUv.y * 4.0 + uTime * 0.05));
    float mist = 0.72 + (streak1 * 0.55 + streak2 * 0.45) * 0.45;

    float alpha = edgeFade * verticalFade * mist * uIntensity;
    if (alpha < 0.002) discard;

    gl_FragColor = vec4(uColor, alpha);
  }
`;

// ─── STUDIO DUST MOTES ───────────────────────────────────────────────────────
const dustVert = `
  attribute float aPhase;
  attribute float aSize;
  attribute float aSpeed;

  uniform float uTime;
  uniform float uPixelRatio;

  varying float vAlpha;

  void main() {
    vec3 pos = position;
    pos.y += sin(uTime * aSpeed + aPhase) * 0.35;
    pos.x += cos(uTime * aSpeed * 0.7 + aPhase * 1.4) * 0.25;
    pos.z += sin(uTime * aSpeed * 0.5 + aPhase * 0.8) * 0.2;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / -mvPos.z), 1.5, 22.0);
    gl_Position = projectionMatrix * mvPos;

    float twinkle = 0.45 + 0.55 * sin(uTime * 1.3 + aPhase * 3.1);
    float depthFade = smoothstep(-9.0, -1.0, mvPos.z) * smoothstep(-0.8, -2.5, mvPos.z);
    vAlpha = twinkle * depthFade * 0.55;
  }
`;

const dustFrag = `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float soft = pow(smoothstep(0.5, 0.05, d), 1.6);
    gl_FragColor = vec4(uColor, soft * vAlpha);
  }
`;

// ─── FLOOR CAUSTIC / LIGHT POOL ──────────────────────────────────────────────
const poolVert = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const poolFrag = `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColor;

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
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float angle = atan(p.y, p.x);
    float caustic = noise(vec2(cos(angle) * 2.5 + uTime * 0.18, sin(angle) * 2.5 - uTime * 0.14) + r * 3.0);
    float halo = smoothstep(1.0, 0.2, r);
    float ring = smoothstep(0.18, 0.42, r) * smoothstep(0.85, 0.45, r);

    float alpha = (halo * 0.09 + ring * caustic * 0.12);
    if (alpha < 0.003) discard;

    gl_FragColor = vec4(uColor, alpha);
  }
`;

// ─── 3D CURVED TEA LEAF GEOMETRY ─────────────────────────────────────────────
function createTeaLeafGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.18);
  shape.bezierCurveTo(0.085, -0.09, 0.095, 0.08, 0, 0.2);
  shape.bezierCurveTo(-0.095, 0.08, -0.085, -0.09, 0, -0.18);

  const geo = new THREE.ShapeGeometry(shape, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Natural cup + lengthwise arch like a real steeped tea leaf
    const arch = -y * y * 1.1;
    const fold = Math.abs(x) * 0.35;
    pos.setZ(i, arch + fold);
  }
  geo.computeVertexNormals();
  return geo;
}

type LeafSeed = {
  basePos: [number, number, number];
  rot: [number, number, number];
  speed: number;
  phase: number;
  scale: number;
};

export function AmbientGeometry({
  reducedMotion,
  mobile,
}: {
  reducedMotion: boolean;
  mobile: boolean;
}) {
  const beamRef = useRef<THREE.Mesh>(null);
  const poolRef = useRef<THREE.Mesh>(null);
  const leavesRef = useRef<THREE.InstancedMesh>(null);

  const beamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color("#f5ead4") },
          uIntensity: { value: mobile ? 0.045 : 0.065 },
        },
        vertexShader: beamVert,
        fragmentShader: beamFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [mobile],
  );

  const poolMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color("#8cab64") },
        },
        vertexShader: poolVert,
        fragmentShader: poolFrag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  // Studio dust motes
  const dustCount = mobile ? 45 : 130;
  const dustGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(dustCount * 3);
    const phases = new Float32Array(dustCount);
    const sizes = new Float32Array(dustCount);
    const speeds = new Float32Array(dustCount);

    let seed = 211;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < dustCount; i += 1) {
      positions[i * 3] = (rand() - 0.5) * 9.5;
      positions[i * 3 + 1] = (rand() - 0.35) * 5.2;
      positions[i * 3 + 2] = (rand() - 0.5) * 5.5 - 0.5;
      phases[i] = rand() * Math.PI * 2;
      sizes[i] = 0.7 + rand() * 1.9;
      speeds[i] = 0.2 + rand() * 0.35;
    }

    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
    return geo;
  }, [dustCount]);

  const dustMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1.5 },
          uColor: { value: new THREE.Color("#e8dec8") },
        },
        vertexShader: dustVert,
        fragmentShader: dustFrag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  // Curved 3D Tea Leaves in background depth
  const leafCount = mobile ? 10 : 24;
  const leafGeo = useMemo(() => createTeaLeafGeometry(), []);
  const leafMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color("#4f6b32"),
        roughness: 0.65,
        metalness: 0.05,
        side: THREE.DoubleSide,
      }),
    [],
  );

  const leafSeeds = useMemo<LeafSeed[]>(() => {
    const items: LeafSeed[] = [];
    let seed = 523;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < leafCount; i += 1) {
      items.push({
        basePos: [
          (rand() - 0.5) * 9.0,
          (rand() - 0.35) * 4.5,
          -1.2 - rand() * 2.8,
        ],
        rot: [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI],
        speed: 0.25 + rand() * 0.35,
        phase: rand() * Math.PI * 2,
        scale: 0.75 + rand() * 0.9,
      });
    }
    return items;
  }, [leafCount]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const targetColor = useMemo(() => new THREE.Color(), []);
  const warmBeamColor = useMemo(() => new THREE.Color("#f5ead4"), []);
  const beamTargetVec = useMemo(() => new THREE.Vector3(), []);
  const beamPos = useMemo(() => new THREE.Vector3(2.8, 5.8, 3.2), []);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const dirVec = useMemo(() => new THREE.Vector3(), []);
  const leafPos = useMemo(() => new THREE.Vector3(), []);
  const rayOrigin = useMemo(() => new THREE.Vector3(), []);
  const rayDir = useMemo(() => new THREE.Vector3(), []);
  const leafRepelOffsets = useMemo(() => new Float32Array(leafCount * 3), [leafCount]);

  useEffect(() => {
    return () => {
      beamMat.dispose();
      poolMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      leafGeo.dispose();
      leafMat.dispose();
    };
  }, [beamMat, poolMat, dustGeo, dustMat, leafGeo, leafMat]);

  useFrame((state, delta) => {
    const t = reducedMotion ? 0 : state.clock.elapsedTime;
    const smoothing = 1 - Math.exp(-delta * 3.0);

    targetColor.set(sceneState.glow);
    (poolMat.uniforms.uColor.value as THREE.Color).lerp(targetColor, smoothing);
    (beamMat.uniforms.uColor.value as THREE.Color).lerp(
      warmBeamColor.clone().lerp(targetColor, 0.22),
      smoothing,
    );

    beamMat.uniforms.uTime.value = t;
    poolMat.uniforms.uTime.value = t;
    dustMat.uniforms.uTime.value = t;

    // Aim volumetric cone from overhead spotlight [2.8, 5.8, 3.2] to cup
    if (beamRef.current) {
      beamTargetVec.set(sceneState.x, sceneState.y - 0.4, sceneState.z);
      dirVec.subVectors(beamTargetVec, beamPos);
      const len = dirVec.length();
      beamRef.current.position.copy(beamPos).addScaledVector(dirVec, 0.5);
      beamRef.current.scale.set(1, len / 6.5, 1);
      beamRef.current.quaternion.setFromUnitVectors(upVec, dirVec.clone().normalize().negate());
    }

    // Track floor caustic pool under the cup
    if (poolRef.current) {
      poolRef.current.position.x = lerp(poolRef.current.position.x, sceneState.x, smoothing);
      poolRef.current.position.z = lerp(poolRef.current.position.z, sceneState.z, smoothing);
    }

    // Animate drifting tea leaves in background depth + hover repulsion
    if (leavesRef.current) {
      const hasPointer = !mobile && !reducedMotion;
      if (hasPointer) {
        rayOrigin.copy(state.camera.position);
        rayDir
          .set(sceneState.pointerX, -sceneState.pointerY, 0.5)
          .unproject(state.camera)
          .sub(rayOrigin)
          .normalize();
      }

      for (let i = 0; i < leafSeeds.length; i += 1) {
        const s = leafSeeds[i];
        const driftX = Math.sin(t * s.speed + s.phase) * 0.35;
        const driftY = Math.cos(t * s.speed * 0.8 + s.phase) * 0.25;
        leafPos.set(
          s.basePos[0] + driftX,
          s.basePos[1] + driftY,
          s.basePos[2],
        );

        const repelMag = updatePointerRepulsion(
          i,
          leafPos,
          leafRepelOffsets,
          rayOrigin,
          rayDir,
          hasPointer,
          delta,
          1.75,
          1.25,
        );

        dummy.position.copy(leafPos);
        dummy.rotation.set(
          s.rot[0] + t * s.speed * 0.6 + repelMag * 1.4,
          s.rot[1] + t * s.speed * 0.4 + repelMag * 1.0,
          s.rot[2] + Math.sin(t * 0.5 + s.phase) * 0.3,
        );
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        leavesRef.current.setMatrixAt(i, dummy.matrix);
      }
      leavesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Volumetric spotlight shaft */}
      <mesh ref={beamRef} material={beamMat} renderOrder={2}>
        <cylinderGeometry args={[0.22, 1.95, 6.5, 32, 1, true]} />
      </mesh>

      {/* Soft caustic/light pool on cyclorama floor under the cup */}
      <mesh
        ref={poolRef}
        position={[sceneState.x, -1.23, sceneState.z]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={poolMat}
        renderOrder={1}
      >
        <planeGeometry args={[3.4, 3.4]} />
      </mesh>

      {/* Floating studio dust motes */}
      <points geometry={dustGeo} material={dustMat} renderOrder={3} />

      {/* Background sculpted 3D tea leaves (soft-blurred by DoF) */}
      <instancedMesh
        ref={leavesRef}
        args={[leafGeo, leafMat, leafCount]}
        castShadow={false}
        receiveShadow={false}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoverFocus(e.point);
        }}
        onPointerMove={(e) => setHoverFocus(e.point)}
        onPointerOut={() => setHoverFocus(null)}
      />
    </group>
  );
}
