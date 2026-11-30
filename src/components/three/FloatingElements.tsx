"use no memo";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { sceneState, setHoverFocus } from "@/lib/sceneState";
import { createDropBodies, resetDropBodies, stepDropPhysics, type DropBodyState } from "@/lib/dropPhysics";
import { updatePointerRepulsion } from "@/lib/pointerRepulsion";
import { getTuning, useSceneTuning } from "@/lib/tuningStore";

useGLTF.preload("/models/biji-kopi.glb");
useGLTF.preload("/models/bunga.glb");

function extractNormalizedModel(
  modelScene: THREE.Object3D,
  targetSize: number,
  fallbackColor: string,
) {
  let foundMesh: THREE.Mesh | null = null;
  modelScene.updateMatrixWorld(true);
  modelScene.traverse((child) => {
    if (!foundMesh && child instanceof THREE.Mesh && child.geometry) {
      foundMesh = child;
    }
  });

  if (!foundMesh) {
    return {
      geometry: new THREE.SphereGeometry(targetSize * 0.4, 14, 12),
      material: new THREE.MeshStandardMaterial({
        color: new THREE.Color(fallbackColor),
        roughness: 0.48,
        metalness: 0.05,
      }),
    };
  }

  const mesh = foundMesh as THREE.Mesh;
  const geo = mesh.geometry.clone();
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    const size = new THREE.Vector3();
    geo.boundingBox.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
    const normalizeScale = targetSize / maxDim;
    geo.center();
    geo.scale(normalizeScale, normalizeScale, normalizeScale);
  }

  const rawMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const mat = rawMat
    ? rawMat.clone()
    : new THREE.MeshStandardMaterial({
        color: new THREE.Color(fallbackColor),
        roughness: 0.48,
        metalness: 0.05,
      });

  return { geometry: geo, material: mat };
}

const pathlineVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const pathlineFragmentShader = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uWind;
  uniform vec3 uColor;
  uniform float uDirection;
  uniform float uVisibility;

  void main() {
    // Traveling wind streak pulses along the spline UV.x
    float flow = fract(vUv.x * 3.0 - uTime * 0.45 * uDirection);
    float streak = smoothstep(0.0, 0.18, flow) * smoothstep(0.65, 0.18, flow);
    float ends = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);

    float alpha = streak * ends * (0.08 + uWind * 0.34) * uVisibility;
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

type InstanceSeed = {
  offset: number;
  radialSpread: number;
  radialAngle: number;
  speed: number;
  scale: number;
  spinSpeed: number;
};

function generateSeeds(count: number, seedStart: number): InstanceSeed[] {
  const items: InstanceSeed[] = [];
  let seed = seedStart;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i += 1) {
    items.push({
      offset: rand(),
      radialSpread: 0.06 + rand() * 0.36,
      radialAngle: rand() * Math.PI * 2,
      speed: 0.085 + rand() * 0.055,
      scale: 0.65 + rand() * 0.65,
      spinSpeed: (rand() - 0.5) * 4.5,
    });
  }
  return items;
}

export function FloatingElements({
  reducedMotion,
  mobile = false,
}: {
  reducedMotion: boolean;
  mobile?: boolean;
}) {
  const tuning = useSceneTuning();

  // Pick desktop or mobile count depending on the platform prop
  const activeBeanCount    = mobile ? tuning.beanCountMobile    : tuning.beanCount;
  const activeBlossomCount = mobile ? tuning.blossomCountMobile : tuning.blossomCount;
  const beanMeshRef = useRef<THREE.InstancedMesh>(null);
  const blossomMeshRef = useRef<THREE.InstancedMesh>(null);
  const beanPathMatRef = useRef<THREE.ShaderMaterial>(null);
  const blossomPathMatRef = useRef<THREE.ShaderMaterial>(null);
  const yyBeanPathMatRef = useRef<THREE.ShaderMaterial>(null);
  const yyBlossomPathMatRef = useRef<THREE.ShaderMaterial>(null);
  const yyGroupRef = useRef<THREE.Group>(null);

  const maxCount = 1200;
  const beanSeeds = useMemo(() => generateSeeds(maxCount, 101), []);
  const blossomSeeds = useMemo(() => generateSeeds(maxCount, 307), []);

  // Game-style 3D spline paths curving around the cup
  const beanCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-4.8, 1.8, -1.6),
        new THREE.Vector3(-2.3, 0.95, 0.55),
        new THREE.Vector3(-0.35, -0.25, 0.85),
        new THREE.Vector3(2.1, -0.85, -0.25),
        new THREE.Vector3(4.9, 0.4, -1.8),
      ]),
    [],
  );

  const blossomCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(4.9, 1.5, -1.5),
        new THREE.Vector3(2.2, 0.65, 0.6),
        new THREE.Vector3(0.2, -0.1, -0.65),
        new THREE.Vector3(-2.1, -0.75, 0.45),
        new THREE.Vector3(-4.8, -0.2, -1.7),
      ]),
    [],
  );

  const beanTubeGeo = useMemo(() => new THREE.TubeGeometry(beanCurve, 96, 0.01, 6, false), [beanCurve]);
  const blossomTubeGeo = useMemo(() => new THREE.TubeGeometry(blossomCurve, 96, 0.01, 6, false), [blossomCurve]);

  // Section 2 ("ritual") Yin-Yang double-helix spiral curves around the cup
  const { yyBeanCurve, yyBlossomCurve } = useMemo(() => {
    const buildHelix = (phaseOffset: number) => {
      const pts: THREE.Vector3[] = [];
      const steps = 40;
      const turns = 2.15;
      for (let i = 0; i <= steps; i += 1) {
        const u = i / steps;
        const theta = u * Math.PI * 2 * turns + phaseOffset;
        const radius = 1.05 + 0.65 * Math.sin(u * Math.PI);
        const y = (u - 0.5) * 3.3;
        pts.push(new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius));
      }
      return new THREE.CatmullRomCurve3(pts);
    };
    return {
      yyBeanCurve: buildHelix(0),
      yyBlossomCurve: buildHelix(Math.PI),
    };
  }, []);

  const yyBeanTubeGeo = useMemo(() => new THREE.TubeGeometry(yyBeanCurve, 128, 0.012, 6, false), [yyBeanCurve]);
  const yyBlossomTubeGeo = useMemo(() => new THREE.TubeGeometry(yyBlossomCurve, 128, 0.012, 6, false), [yyBlossomCurve]);

  const { scene: beanScene } = useGLTF("/models/biji-kopi.glb");
  const { scene: blossomScene } = useGLTF("/models/bunga.glb");

  const { geometry: beanGeometry, material: beanMaterial } = useMemo(
    () => extractNormalizedModel(beanScene, 0.24, "#472715"),
    [beanScene],
  );

  const { geometry: blossomGeometry, material: blossomMaterial } = useMemo(
    () => extractNormalizedModel(blossomScene, 0.28, "#95bc5a"),
    [blossomScene],
  );

  const beanPathUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWind: { value: 0.15 },
      uColor: { value: new THREE.Color("#c87d55") },
      uDirection: { value: 1.0 },
      uVisibility: { value: 1.0 },
    }),
    [],
  );

  const blossomPathUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWind: { value: 0.15 },
      uColor: { value: new THREE.Color("#95bc5a") },
      uDirection: { value: 1.0 },
      uVisibility: { value: 1.0 },
    }),
    [],
  );

  const yyBeanPathUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWind: { value: 0.15 },
      uColor: { value: new THREE.Color("#c87d55") },
      uDirection: { value: 1.0 },
      uVisibility: { value: 0.0 },
    }),
    [],
  );

  const yyBlossomPathUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWind: { value: 0.15 },
      uColor: { value: new THREE.Color("#95bc5a") },
      uDirection: { value: -1.0 },
      uVisibility: { value: 0.0 },
    }),
    [],
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const pt = useMemo(() => new THREE.Vector3(), []);
  const tangent = useMemo(() => new THREE.Vector3(), []);
  const yyPtRef = useRef(new THREE.Vector3());
  const yyTangent = useMemo(() => new THREE.Vector3(), []);
  const normalVec = useMemo(() => new THREE.Vector3(), []);
  const binormalVec = useMemo(() => new THREE.Vector3(), []);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const lookMatrix = useMemo(() => new THREE.Matrix4(), []);
  const targetQuat = useMemo(() => new THREE.Quaternion(), []);
  const spinQuat = useMemo(() => new THREE.Quaternion(), []);
  const spinEuler = useMemo(() => new THREE.Euler(), []);
  const currentWindRef = useRef(0.15);
  const spiralBlendRef = useRef(0);
  const dropBlendRef = useRef(0);
  const wasLocationRef = useRef(false);
  const beanRepelOffsets = useMemo(() => new Float32Array(maxCount * 3), []);
  const blossomRepelOffsets = useMemo(() => new Float32Array(maxCount * 3), []);
  const rayOrigin = useMemo(() => new THREE.Vector3(), []);
  const rayDir = useMemo(() => new THREE.Vector3(), []);
  const beanBodies = useMemo(() => createDropBodies(maxCount, 701), []);
  const blossomBodies = useMemo(() => createDropBodies(maxCount, 907), []);
  const pileGrid = useMemo(() => new Float32Array(36 * 36), []);
  const cupPosVec = useMemo(() => new THREE.Vector3(), []);
  const dropPt = useMemo(() => new THREE.Vector3(), []);
  const dropEuler = useMemo(() => new THREE.Euler(), []);
  const dropQuat = useMemo(() => new THREE.Quaternion(), []);

  useEffect(() => {
    return () => {
      beanGeometry.dispose();
      blossomGeometry.dispose();
      beanMaterial.dispose();
      blossomMaterial.dispose();
      beanTubeGeo.dispose();
      blossomTubeGeo.dispose();
      yyBeanTubeGeo.dispose();
      yyBlossomTubeGeo.dispose();
    };
  }, [
    beanGeometry,
    blossomGeometry,
    beanMaterial,
    blossomMaterial,
    beanTubeGeo,
    blossomTubeGeo,
    yyBeanTubeGeo,
    yyBlossomTubeGeo,
  ]);

  useFrame((state, delta) => {
    const t = reducedMotion ? 0 : state.clock.elapsedTime;
    const liveTuning = getTuning();
    const activeBeanCount = Math.min(maxCount, Math.max(0, mobile ? liveTuning.beanCountMobile : liveTuning.beanCount));
    const activeBlossomCount = Math.min(maxCount, Math.max(0, mobile ? liveTuning.blossomCountMobile : liveTuning.blossomCount));

    currentWindRef.current +=
      (sceneState.windFlow - currentWindRef.current) * (1 - Math.exp(-delta * 2.5));
    const wind = currentWindRef.current;

    const targetSpiral = sceneState.activeSection === "ritual" ? 1 : 0;
    spiralBlendRef.current +=
      (targetSpiral - spiralBlendRef.current) * (1 - Math.exp(-delta * 2.8));
    const spiralBlend = spiralBlendRef.current;
    const spiralRotY = t * 0.42 * liveTuning.windSpeed;

    const isLocation = sceneState.activeSection === "location";
    if (isLocation && !wasLocationRef.current) {
      const gatherCenterX = mobile ? 0 : 0.35;
      resetDropBodies(beanBodies, activeBeanCount, gatherCenterX, 701);
      resetDropBodies(blossomBodies, activeBlossomCount, gatherCenterX, 907);
    }
    wasLocationRef.current = isLocation;

    dropBlendRef.current +=
      ((isLocation ? 1 : 0) - dropBlendRef.current) * (1 - Math.exp(-delta * 4.5));
    const dropBlend = dropBlendRef.current;

    if (dropBlend > 0.01 && !reducedMotion) {
      cupPosVec.set(sceneState.x, sceneState.y, sceneState.z);
      stepDropPhysics(beanBodies, activeBeanCount, delta, cupPosVec, sceneState.scale, pileGrid, true);
      stepDropPhysics(blossomBodies, activeBlossomCount, delta, cupPosVec, sceneState.scale, pileGrid, false);
    }

    if (yyGroupRef.current) {
      yyGroupRef.current.position.set(sceneState.x, sceneState.y, sceneState.z);
      yyGroupRef.current.rotation.y = spiralRotY;
    }

    const pathVisibility = (1 - spiralBlend) * (1 - dropBlend);
    if (beanPathMatRef.current) {
      beanPathMatRef.current.uniforms.uTime.value = t * liveTuning.windSpeed;
      beanPathMatRef.current.uniforms.uWind.value = wind;
      beanPathMatRef.current.uniforms.uVisibility.value = pathVisibility;
    }
    if (blossomPathMatRef.current) {
      blossomPathMatRef.current.uniforms.uTime.value = t * liveTuning.windSpeed;
      blossomPathMatRef.current.uniforms.uWind.value = wind;
      blossomPathMatRef.current.uniforms.uVisibility.value = pathVisibility;
    }
    if (yyBeanPathMatRef.current) {
      yyBeanPathMatRef.current.uniforms.uTime.value = t * liveTuning.windSpeed;
      yyBeanPathMatRef.current.uniforms.uWind.value = wind;
      yyBeanPathMatRef.current.uniforms.uVisibility.value = spiralBlend * (1 - dropBlend);
    }
    if (yyBlossomPathMatRef.current) {
      yyBlossomPathMatRef.current.uniforms.uTime.value = t * liveTuning.windSpeed;
      yyBlossomPathMatRef.current.uniforms.uWind.value = wind;
      yyBlossomPathMatRef.current.uniforms.uVisibility.value = spiralBlend * (1 - dropBlend);
    }

    const hasPointer = !mobile && !reducedMotion;
    if (hasPointer) {
      rayOrigin.copy(state.camera.position);
      rayDir
        .set(sceneState.pointerX, -sceneState.pointerY, 0.5)
        .unproject(state.camera)
        .sub(rayOrigin)
        .normalize();
    }

    const updateAlongCurve = (
      mesh: THREE.InstancedMesh | null,
      seeds: InstanceSeed[],
      curve: THREE.CatmullRomCurve3,
      yyCurve: THREE.CatmullRomCurve3,
      bodies: DropBodyState,
      repelOffsets: Float32Array,
      activeCount: number,
    ) => {
      if (!mesh) return;
      const limit = Math.min(seeds.length, activeCount);
      mesh.count = limit;

      for (let i = 0; i < limit; i += 1) {
        const s = seeds[i];
        if (!s) continue;
        const progress = (s.offset + t * s.speed * liveTuning.windSpeed * (0.45 + wind * 1.15)) % 1;

        curve.getPointAt(progress, pt);
        curve.getTangentAt(progress, tangent).normalize();

        if (spiralBlend > 0.001) {
          const yyPt = yyPtRef.current;
          yyCurve.getPointAt(progress, yyPt);
          yyCurve.getTangentAt(progress, yyTangent).normalize();
          yyPt.applyAxisAngle(upVec, spiralRotY);
          yyPt.x += sceneState.x;
          yyPt.y += sceneState.y;
          yyPt.z += sceneState.z;
          yyTangent.applyAxisAngle(upVec, spiralRotY);

          pt.lerp(yyPt, spiralBlend);
          tangent.lerp(yyTangent, spiralBlend).normalize();
        }

        // Compute perpendicular basis for spiral drift around the pathline
        normalVec.crossVectors(tangent, upVec).normalize();
        if (normalVec.lengthSq() < 0.001) {
          normalVec.set(1, 0, 0);
        }
        binormalVec.crossVectors(tangent, normalVec).normalize();

        const swirlAngle = s.radialAngle + t * 1.4 + progress * 6.0;
        const spread = s.radialSpread * (1.35 - wind * 0.65) * (1 - spiralBlend * 0.45);

        pt.addScaledVector(normalVec, Math.cos(swirlAngle) * spread);
        pt.addScaledVector(binormalVec, Math.sin(swirlAngle) * spread);

        if (dropBlend > 0.001) {
          const i3 = i * 3;
          dropPt.set(bodies.pos[i3], bodies.pos[i3 + 1], bodies.pos[i3 + 2]);
          pt.lerp(dropPt, dropBlend);
        }

        // Scatter away from mouse cursor when hovered nearby
        const repelMag = updatePointerRepulsion(
          i,
          pt,
          repelOffsets,
          rayOrigin,
          rayDir,
          hasPointer,
          delta,
          1.35,
          1.05,
        );

        // Align orientation along pathline tangent + natural tumble spin
        lookMatrix.lookAt(pt, pt.clone().add(tangent), upVec);
        targetQuat.setFromRotationMatrix(lookMatrix);
        spinEuler.set(
          t * s.spinSpeed + repelMag * 1.6,
          t * s.spinSpeed * 0.7 + repelMag * 1.1,
          swirlAngle * 0.4,
        );
        spinQuat.setFromEuler(spinEuler);
        targetQuat.multiply(spinQuat);

        if (dropBlend > 0.001) {
          const i3 = i * 3;
          dropEuler.set(bodies.rot[i3], bodies.rot[i3 + 1], bodies.rot[i3 + 2]);
          dropQuat.setFromEuler(dropEuler);
          targetQuat.slerp(dropQuat, dropBlend);
        }

        const edgeFade = Math.sin(progress * Math.PI);
        const curveScale = s.scale * (0.25 + edgeFade * 0.85);
        const scale = curveScale + (s.scale * 0.9 - curveScale) * dropBlend;

        dummy.position.copy(pt);
        dummy.quaternion.copy(targetQuat);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }

      mesh.instanceMatrix.needsUpdate = true;
    };

    updateAlongCurve(beanMeshRef.current, beanSeeds, beanCurve, yyBeanCurve, beanBodies, beanRepelOffsets, activeBeanCount);
    updateAlongCurve(blossomMeshRef.current, blossomSeeds, blossomCurve, yyBlossomCurve, blossomBodies, blossomRepelOffsets, activeBlossomCount);
  });

  return (
    <group>
      {/* Glowing Wind Pathlines along the 3D splines */}
      <mesh geometry={beanTubeGeo}>
        <shaderMaterial
          ref={beanPathMatRef}
          vertexShader={pathlineVertexShader}
          fragmentShader={pathlineFragmentShader}
          uniforms={beanPathUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      <mesh geometry={blossomTubeGeo}>
        <shaderMaterial
          ref={blossomPathMatRef}
          vertexShader={pathlineVertexShader}
          fragmentShader={pathlineFragmentShader}
          uniforms={blossomPathUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Section 2 Yin-Yang double-helix spiral pathlines */}
      <group ref={yyGroupRef}>
        <mesh geometry={yyBeanTubeGeo}>
          <shaderMaterial
            ref={yyBeanPathMatRef}
            vertexShader={pathlineVertexShader}
            fragmentShader={pathlineFragmentShader}
            uniforms={yyBeanPathUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        <mesh geometry={yyBlossomTubeGeo}>
          <shaderMaterial
            ref={yyBlossomPathMatRef}
            vertexShader={pathlineVertexShader}
            fragmentShader={pathlineFragmentShader}
            uniforms={yyBlossomPathUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Instanced 3D Coffee Beans & Matcha Blossoms riding the pathlines */}
      <instancedMesh
        ref={beanMeshRef}
        args={[beanGeometry, beanMaterial, maxCount]}
        count={activeBeanCount}
        castShadow={!mobile}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoverFocus(e.point);
        }}
        onPointerMove={(e) => setHoverFocus(e.point)}
        onPointerOut={() => setHoverFocus(null)}
      />
      <instancedMesh
        ref={blossomMeshRef}
        args={[blossomGeometry, blossomMaterial, maxCount]}
        count={activeBlossomCount}
        castShadow={!mobile}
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
