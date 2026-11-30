"use no memo";

import { Suspense, useEffect, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AdaptiveDpr, AdaptiveEvents } from "@react-three/drei";
import { AgXToneMapping } from "three";
import { AmbientGeometry } from "@/components/three/AmbientGeometry";
import { Backdrop } from "@/components/three/Backdrop";
import { Cup } from "@/components/three/Cup";
import { Effects } from "@/components/three/Effects";
import { FloatingElements } from "@/components/three/FloatingElements";
import { Lights } from "@/components/three/Lights";
import { MatchaPowderFX } from "@/components/three/MatchaPowderFX";
import { SceneScrollController } from "@/components/three/SceneScrollController";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { sceneState } from "@/lib/sceneState";

/** Triggers R3F movement regression while scrolling, dragging, or stirring. */
function MovementRegression() {
  const regress = useThree((state) => state.performance.regress);

  useFrame(() => {
    if (
      sceneState.isDragging ||
      Math.abs(sceneState.velocity) > 2 ||
      sceneState.stirEnergy > 0.08
    ) {
      regress();
    }
  });

  return null;
}

export default function Scene() {
  const [visible, setVisible] = useState(true);
  const prefersReducedMotion = usePrefersReducedMotion();
  const isMobile = useMediaQuery("(max-width: 767px)");

  useEffect(() => {
    const onVisibilityChange = () => setVisible(!document.hidden);

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  return (
    <>
      <SceneScrollController />
      <Canvas
        shadows={!isMobile}
        dpr={isMobile ? [0.5, 0.85] : [1, 1.4]}
        frameloop={visible ? "always" : "never"}
        performance={{ min: isMobile ? 0.45 : 0.65, debounce: 220 }}
        gl={{
          antialias: false,
          alpha: false,
          toneMapping: AgXToneMapping,
          toneMappingExposure: 1,
          powerPreference: "high-performance",
        }}
        camera={{ position: [0, 0.25, 6.5], fov: 32, near: 0.1, far: 40 }}
        onCreated={({ gl }) => {
          gl.setClearColor("#090706");
        }}
      >
        <fog attach='fog' args={["#090706", 7.5, 18]} />
        <MovementRegression />
        <Lights mobile={isMobile} />
        <Backdrop />

        <Suspense fallback={null}>
          <Cup reducedMotion={prefersReducedMotion} mobile={isMobile} />
        </Suspense>

        <MatchaPowderFX reducedMotion={prefersReducedMotion} mobile={isMobile} />
        <Suspense fallback={null}>
          <FloatingElements reducedMotion={prefersReducedMotion} mobile={isMobile} />
        </Suspense>
        <AmbientGeometry reducedMotion={prefersReducedMotion} mobile={isMobile} />

        {!isMobile ? <Effects /> : null}
        <AdaptiveDpr pixelated />
        <AdaptiveEvents />
      </Canvas>
    </>
  );
}
