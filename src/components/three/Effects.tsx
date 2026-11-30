"use no memo";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Bloom, ChromaticAberration, DepthOfField, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction, type ChromaticAberrationEffect } from "postprocessing";
import * as THREE from "three";
import { SpiralZoom, type SpiralZoomEffectImpl } from "@/components/three/SpiralZoomEffect";
import { sceneState } from "@/lib/sceneState";
import { getTuning, useSceneTuning } from "@/lib/tuningStore";

export function Effects() {
  const tuning = useSceneTuning();
  const chromaRef = useRef<ChromaticAberrationEffect>(null);
  const spiralRef = useRef<SpiralZoomEffectImpl>(null);
  const offsetVec = useMemo(() => new THREE.Vector2(0.001, 0.001), []);
  const smoothFocusPos = useMemo(() => new THREE.Vector3(sceneState.x, sceneState.y, sceneState.z), []);
  const targetFocusPos = useMemo(() => new THREE.Vector3(), []);
  const focusScreenPos = useMemo(() => new THREE.Vector3(), []);
  const spiralCenter = useMemo(() => new THREE.Vector2(0.5, 0.5), []);
  const spiralFadeRef = useRef(1);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const liveTuning = getTuning();
    const stirPulse = sceneState.stirEnergy * 0.0007 + Math.min(0.001, Math.abs(sceneState.velocity) * 0.000001);
    const idleDrift = Math.sin(t * 0.35) * 0.00015;
    const val = liveTuning.chromaticOffset + stirPulse + idleDrift;
    offsetVec.set(val, val * 0.85);
    if (chromaRef.current?.offset) {
      chromaRef.current.offset.copy(offsetVec);
    }

    // Rack-focus smoothly to the hovered object (cup, bean, blossom, or leaf),
    // or return to the cup center when not hovering
    if (sceneState.hoverFocus.active) {
      targetFocusPos.set(sceneState.hoverFocus.x, sceneState.hoverFocus.y, sceneState.hoverFocus.z);
    } else {
      targetFocusPos.set(sceneState.x, sceneState.y, sceneState.z);
    }
    const focusLerp = 1 - Math.exp(-delta * 6.5);
    smoothFocusPos.lerp(targetFocusPos, focusLerp);

    // Spiral fade: smoothly kill all spiral params when in the final section
    const targetSpiralFade = sceneState.activeSection === "location" ? 0 : 1;
    spiralFadeRef.current += (targetSpiralFade - spiralFadeRef.current) * (1 - Math.exp(-delta * 3.5));
    const spiralFade = spiralFadeRef.current;

    if (spiralRef.current) {
      focusScreenPos.copy(smoothFocusPos).project(state.camera);
      spiralCenter.set(THREE.MathUtils.clamp(focusScreenPos.x * 0.5 + 0.5, 0.1, 0.9), THREE.MathUtils.clamp(focusScreenPos.y * 0.5 + 0.5, 0.1, 0.9));
      spiralRef.current.center = spiralCenter;

      const hoverActive = sceneState.hoverFocus.active ? 1 : 0;
      const motionBoost =
        sceneState.stirEnergy * 0.06 +
        Math.min(0.14, Math.abs(sceneState.velocity) * 0.00005) +
        hoverActive * 0.05;

      spiralRef.current.zoomStrength = (liveTuning.spiralZoom + motionBoost * 0.65) * spiralFade;
      spiralRef.current.spiralStrength = (liveTuning.spiralSpin + motionBoost) * spiralFade;
      spiralRef.current.colorSplit = (liveTuning.spiralColorSplit + motionBoost * 0.85) * spiralFade;
      spiralRef.current.clearRadius +=
        ((hoverActive ? 0.16 : 0.21) - spiralRef.current.clearRadius) * focusLerp;
    }
  });

  return (
    <EffectComposer multisampling={0} resolutionScale={0.9}>
      <DepthOfField target={smoothFocusPos} worldFocusDistance={tuning.dofFocusDistance} worldFocusRange={tuning.dofFocalLength} bokehScale={tuning.dofBokeh} height={480} />
      <SpiralZoom ref={spiralRef} zoomStrength={tuning.spiralZoom} spiralStrength={tuning.spiralSpin} colorSplit={tuning.spiralColorSplit} clearRadius={0.2} />
      <Bloom intensity={tuning.bloomIntensity} luminanceThreshold={0.78} luminanceSmoothing={0.28} mipmapBlur radius={0.5} />
      <ChromaticAberration ref={chromaRef} blendFunction={BlendFunction.NORMAL} offset={offsetVec} radialModulation modulationOffset={0.32} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.075} />
      <Vignette offset={0.22} darkness={0.58} />
    </EffectComposer>
  );
}
