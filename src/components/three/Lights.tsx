"use no memo";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import type * as THREE from "three";
import { sceneState } from "@/lib/sceneState";
import { useSceneTuning } from "@/lib/tuningStore";
import { lerp } from "@/lib/utils";

export function Lights({ mobile }: { mobile: boolean }) {
  const tuning = useSceneTuning();
  const rimGroupRef = useRef<THREE.Group>(null);
  const keyTarget = useRef<THREE.Object3D>(null);
  const keySpotRef = useRef<THREE.SpotLight>(null);
  const hairSpotRef = useRef<THREE.SpotLight>(null);
  const fillSpotRef = useRef<THREE.SpotLight>(null);

  useFrame((state, delta) => {
    const smoothing = 1 - Math.exp(-delta * 4);

    // Key light target tracks cup
    if (keyTarget.current) {
      keyTarget.current.position.x = lerp(keyTarget.current.position.x, sceneState.x, smoothing);
      keyTarget.current.position.y = lerp(keyTarget.current.position.y, sceneState.y - 0.15, smoothing);
      keyTarget.current.position.z = lerp(keyTarget.current.position.z, sceneState.z, smoothing);
      keyTarget.current.updateMatrixWorld();
    }
    if (keySpotRef.current && keyTarget.current) {
      keySpotRef.current.target = keyTarget.current;
    }
    if (hairSpotRef.current && keyTarget.current) {
      hairSpotRef.current.target = keyTarget.current;
    }
    if (fillSpotRef.current && keyTarget.current) {
      fillSpotRef.current.target = keyTarget.current;
    }

    // Slow rotating env group for glass highlight movement
    if (rimGroupRef.current) {
      rimGroupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.14) * 0.3;
    }

    // Animate key light — slow breathing (subtle cinematic pulse)
    if (keySpotRef.current) {
      const breathe = Math.sin(state.clock.elapsedTime * 0.28) * 0.04 + 1.0;
      keySpotRef.current.intensity = tuning.spotIntensity * breathe;
    }
  });

  return (
    <>
      {/* Light target object (tracks cup position) */}
      <object3D ref={keyTarget} position={[sceneState.x, sceneState.y, sceneState.z]} />

      {/* ── Near-black ambient — dark areas stay dark */}
      <ambientLight intensity={tuning.ambientIntensity} color="#1a120a" />

      {/* ── KEY: 3/4 overhead warm spotlight (main drama) */}
      <spotLight
        ref={keySpotRef}
        position={[2.8, 5.8, 3.2]}
        angle={0.28}
        penumbra={0.72}
        decay={1.6}
        distance={20}
        intensity={tuning.spotIntensity}
        color="#fff4e0"
        castShadow={!mobile}
        shadow-mapSize-width={mobile ? 512 : 2048}
        shadow-mapSize-height={mobile ? 512 : 2048}
        shadow-bias={-0.0003}
        shadow-camera-near={0.5}
        shadow-camera-far={25}
      />

      {/* ── HAIR/BACK: rim light from above-behind — separates cup from bg */}
      <spotLight
        ref={hairSpotRef}
        position={[-1.8, 5.2, -4.5]}
        angle={0.22}
        penumbra={0.9}
        decay={1.9}
        distance={18}
        intensity={28}
        color="#aed6a0"
      />

      {/* ── RIM: left-side matcha-colored kicker */}
      <spotLight
        ref={fillSpotRef}
        position={[-4.2, 2.6, -1.8]}
        angle={0.44}
        penumbra={0.9}
        decay={1.8}
        distance={14}
        intensity={18}
        color="#7aab50"
      />

      {/* ── Ground bounce: very low warm fill from below */}
      <pointLight
        position={[0, -2.8, 1.8]}
        intensity={5}
        color="#c87d55"
        distance={8}
        decay={2}
      />

      {/* ── High-quality env map for glass/ice reflections only */}
      <Environment resolution={mobile ? 64 : 256}>
        <group ref={rimGroupRef}>
          {/* Top softbox — warm fill for glass highlights */}
          <Lightformer
            form="rect"
            intensity={1.4}
            color="#fff5e8"
            position={[0, 6, 1]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[8, 3, 1]}
          />
          {/* Left matcha strip */}
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#8cab64"
            position={[-5, 1.2, 1.5]}
            scale={[0.6, 7, 1]}
            rotation={[0, Math.PI / 2.1, 0]}
          />
          {/* Right clay/amber strip */}
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#c87d55"
            position={[5, 0.6, 1.5]}
            scale={[0.6, 6, 1]}
            rotation={[0, -Math.PI / 2.1, 0]}
          />
          {/* Back hair strip — creates specular line on cup edge */}
          <Lightformer
            form="rect"
            intensity={2.0}
            color="#b8ddb0"
            position={[0, 2, -6]}
            scale={[4, 3, 1]}
          />
        </group>
      </Environment>
    </>
  );
}
