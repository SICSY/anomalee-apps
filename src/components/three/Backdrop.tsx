"use no memo";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Backdrop as DreiBackdrop } from "@react-three/drei";
import * as THREE from "three";
import { sceneState } from "@/lib/sceneState";

export function Backdrop() {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const targetColor = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    if (!matRef.current) return;
    const smoothing = 1 - Math.exp(-delta * 2.4);
    // Keep cyclorama dark obsidian so only the spotlight pool illuminates it
    targetColor.set(sceneState.bgBottom).lerp(new THREE.Color(sceneState.glow), 0.04);
    matRef.current.color.lerp(targetColor, smoothing);
  });

  return (
    <DreiBackdrop
      floor={1.4}
      segments={36}
      receiveShadow
      position={[0, -1.24, -2.8]}
      scale={[30, 12, 8]}
    >
      <meshStandardMaterial
        ref={matRef}
        color="#0b0907"
        roughness={0.95}
        metalness={0.02}
      />
    </DreiBackdrop>
  );
}
