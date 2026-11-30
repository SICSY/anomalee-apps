import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import { gsap, registerGsap, ScrollTrigger } from "@/lib/gsap";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { sceneState } from "@/lib/sceneState";

let activeLenis: Lenis | null = null;

export function getLenis() {
  return activeLenis;
}

export function SmoothScroll({ children }: { children: ReactNode }) {
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    registerGsap();

    if (prefersReducedMotion) {
      return;
    }

    const instance = new Lenis({
      autoRaf: false,
      lerp: 0.085,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.15,
      smoothWheel: true,
      syncTouch: false,
    });

    activeLenis = instance;

    instance.on("scroll", ({ velocity }) => {
      // Feed Lenis's damped velocity directly to Three.js without extra ScrollTrigger overhead
      sceneState.velocity = Math.abs(velocity) < 0.001 ? 0 : velocity * 60;
      ScrollTrigger.update();
    });

    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    let refreshRaf = 0;
    const scheduleRefresh = () => {
      window.cancelAnimationFrame(refreshRaf);
      refreshRaf = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    };

    window.addEventListener("load", scheduleRefresh);
    document.fonts.ready.then(scheduleRefresh).catch(() => undefined);
    scheduleRefresh();

    return () => {
      window.cancelAnimationFrame(refreshRaf);
      window.removeEventListener("load", scheduleRefresh);
      gsap.ticker.remove(tick);
      instance.destroy();
      activeLenis = null;
      sceneState.velocity = 0;
    };
  }, [prefersReducedMotion]);

  return <>{children}</>;
}
