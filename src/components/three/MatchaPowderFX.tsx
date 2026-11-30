"use no memo";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState } from "@/lib/sceneState";
import { getTuning } from "@/lib/tuningStore";
import { lerp } from "@/lib/utils";

const powderMaskVertexShader = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uStir;

  void main() {
    vUv = uv;
    vec3 pos = position;
    // Gentle billowing cloth/powder wave
    pos.z += sin(uv.x * 5.0 + uTime * 0.8) * cos(uv.y * 4.0 - uTime * 0.6) * (0.08 + uStir * 0.14);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const powderMaskFragmentShader = `
  varying vec2 vUv;

  uniform float uTime;
  uniform float uStir;
  uniform vec3 uPowderColor;
  uniform vec3 uHighlightColor;
  uniform float uSeed;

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
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = p * 2.08 + vec2(3.1, 7.4);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 centered = vUv - 0.5;
    float dist = length(centered);
    float angle = atan(centered.y, centered.x);

    // Swirling polar coordinates for powder dispersion
    float swirlAngle = angle + (1.2 - dist) * (1.8 + uStir * 2.2) - uTime * 0.22;
    vec2 swirlUv = vec2(cos(swirlAngle), sin(swirlAngle)) * dist * 3.2;

    float n1 = fbm(swirlUv + vec2(uTime * 0.12 + uSeed, -uTime * 0.09));
    float n2 = fbm(vUv * 5.5 - vec2(uTime * 0.15, uTime * 0.1) + n1 * 1.2);

    // Layered GLSL mask: organic cloud silhouette fading cleanly at edges
    float radialMask = smoothstep(0.5, 0.12, dist);
    float powderMask = smoothstep(0.38 - uStir * 0.08, 0.78, n1 * 0.65 + n2 * 0.45);
    float alpha = radialMask * powderMask * (0.42 + uStir * 0.28);

    vec3 color = mix(uPowderColor, uHighlightColor, smoothstep(0.45, 0.85, n2));

    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.72));
  }
`;

const burstVertexShader = `
  attribute float aAngle;
  attribute float aRadius;
  attribute float aHeight;
  attribute float aSize;

  uniform float uTime;
  uniform float uStir;

  varying float vAlpha;

  void main() {
    float spin = aAngle + uTime * (0.25 + uStir * 1.2);
    float r = aRadius + sin(uTime * 0.8 + aAngle * 2.0) * 0.12 + uStir * 0.25;
    vec3 pos = vec3(
      cos(spin) * r,
      aHeight + sin(uTime * 0.6 + aAngle) * 0.18,
      sin(spin) * r
    );

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = (aSize * (1.0 + uStir * 0.5)) * (1.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;

    vAlpha = 0.35 + 0.45 * sin(uTime * 1.4 + aAngle * 3.0);
  }
`;

const burstFragmentShader = `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.1, d);
    gl_FragColor = vec4(uColor, soft * max(0.08, vAlpha));
  }
`;

export function MatchaPowderFX({
  reducedMotion,
  mobile: _mobile,
}: {
  reducedMotion: boolean;
  mobile: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const veil1Ref = useRef<THREE.ShaderMaterial>(null);
  const veil2Ref = useRef<THREE.ShaderMaterial>(null);
  const burstRef = useRef<THREE.ShaderMaterial>(null);
  const pointsGeoRef = useRef<THREE.BufferGeometry>(null);

  const veil1Uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uStir: { value: 0.2 },
      uPowderColor: { value: new THREE.Color("#6e943a") },
      uHighlightColor: { value: new THREE.Color("#a5c768") },
      uSeed: { value: 1.3 },
    }),
    [],
  );

  const veil2Uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uStir: { value: 0.2 },
      uPowderColor: { value: new THREE.Color("#56752c") },
      uHighlightColor: { value: new THREE.Color("#8eb255") },
      uSeed: { value: 7.7 },
    }),
    [],
  );

  const burstUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uStir: { value: 0.2 },
      uColor: { value: new THREE.Color("#9ec060") },
    }),
    [],
  );

  const { angles, radii, heights, sizes } = useMemo(() => {
    const count = 1500;
    const a = new Float32Array(count);
    const r = new Float32Array(count);
    const h = new Float32Array(count);
    const s = new Float32Array(count);

    let seed = 73;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i += 1) {
      a[i] = rand() * Math.PI * 2;
      r[i] = 0.92 + rand() * 0.95;
      h[i] = (rand() - 0.5) * 1.9;
      s[i] = 12 + rand() * 22;
    }

    return { angles: a, radii: r, heights: h, sizes: s };
  }, []);

  const targetPrimary = useMemo(() => new THREE.Color(), []);
  const targetFoam = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;

    const smoothing = 1 - Math.exp(-delta * 4.5);
    grp.position.x = lerp(grp.position.x, sceneState.x, smoothing);
    grp.position.y = lerp(grp.position.y, sceneState.y, smoothing);
    grp.position.z = lerp(grp.position.z, sceneState.z, smoothing);
    grp.scale.setScalar(lerp(grp.scale.x, sceneState.scale, smoothing));

    const t = reducedMotion ? 0 : state.clock.elapsedTime;
    const stir = sceneState.stirEnergy;

    targetPrimary.set(sceneState.liquidPrimary);
    targetFoam.set(sceneState.foamColor);

    if (veil1Ref.current) {
      veil1Ref.current.uniforms.uTime.value = t;
      veil1Ref.current.uniforms.uStir.value = stir;
      veil1Ref.current.uniforms.uPowderColor.value.lerp(targetPrimary, smoothing);
      veil1Ref.current.uniforms.uHighlightColor.value.lerp(targetFoam, smoothing);
    }

    if (veil2Ref.current) {
      veil2Ref.current.uniforms.uTime.value = t * 0.85;
      veil2Ref.current.uniforms.uStir.value = stir;
      veil2Ref.current.uniforms.uPowderColor.value.lerp(targetPrimary, smoothing);
      veil2Ref.current.uniforms.uHighlightColor.value.lerp(targetFoam, smoothing);
    }

    if (burstRef.current) {
      burstRef.current.uniforms.uTime.value = t;
      burstRef.current.uniforms.uStir.value = stir;
      burstRef.current.uniforms.uColor.value.lerp(targetFoam, smoothing);
    }

    if (pointsGeoRef.current) {
      const liveCount = Math.min(1500, Math.max(0, getTuning().powderCount));
      pointsGeoRef.current.setDrawRange(0, liveCount);
    }
  });

  return (
    <group ref={groupRef} position={[sceneState.x, sceneState.y, sceneState.z]}>
      {/* Back GLSL Powder Mask Layer */}
      <mesh position={[0.1, 0.15, -0.85]} rotation={[0, -0.15, 0.2]}>
        <planeGeometry args={[3.4, 3.4, 24, 24]} />
        <shaderMaterial
          ref={veil1Ref}
          vertexShader={powderMaskVertexShader}
          fragmentShader={powderMaskFragmentShader}
          uniforms={veil1Uniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Mid GLSL Powder Swirl Layer */}
      <mesh position={[-0.25, -0.2, -0.45]} rotation={[0.12, 0.2, -0.35]}>
        <planeGeometry args={[2.6, 2.6, 20, 20]} />
        <shaderMaterial
          ref={veil2Ref}
          vertexShader={powderMaskVertexShader}
          fragmentShader={powderMaskFragmentShader}
          uniforms={veil2Uniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Fine Swirling Matcha / Espresso Powder Particles */}
      <points>
        <bufferGeometry ref={pointsGeoRef}>
          <bufferAttribute attach="attributes-position" args={[new Float32Array(angles.length * 3), 3]} />
          <bufferAttribute attach="attributes-aAngle" args={[angles, 1]} />
          <bufferAttribute attach="attributes-aRadius" args={[radii, 1]} />
          <bufferAttribute attach="attributes-aHeight" args={[heights, 1]} />
          <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
        </bufferGeometry>
        <shaderMaterial
          ref={burstRef}
          vertexShader={burstVertexShader}
          fragmentShader={burstFragmentShader}
          uniforms={burstUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
