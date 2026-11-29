import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import { gsap, registerGsap, ScrollTrigger } from "@/lib/gsap";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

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
      lerp: 0.09,
      wheelMultiplier: 1,
      touchMultiplier: 1.2,
      smoothWheel: true,
      syncTouch: false,
    });

    activeLenis = instance;
    instance.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const refresh = () => ScrollTrigger.refresh();
    const refreshOnFonts = () => {
      document.fonts.ready.then(refresh).catch(() => undefined);
    };

    window.addEventListener("load", refresh);
    refreshOnFonts();
    refresh();

    return () => {
      window.removeEventListener("load", refresh);
      gsap.ticker.remove(tick);
      instance.destroy();
      activeLenis = null;
    };
  }, [prefersReducedMotion]);

  return <>{children}</>;
}
