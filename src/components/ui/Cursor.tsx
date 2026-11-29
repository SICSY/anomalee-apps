import { useEffect, useRef, useState } from "react";
import { gsap, registerGsap } from "@/lib/gsap";

export function Cursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    registerGsap();

    if (!window.matchMedia("(pointer: fine)").matches) {
      return;
    }

    const ring = ringRef.current;
    if (!ring) {
      return;
    }

    gsap.set(ring, { xPercent: -50, yPercent: -50, x: -100, y: -100 });
    const xTo = gsap.quickTo(ring, "x", { duration: 0.35, ease: "power3" });
    const yTo = gsap.quickTo(ring, "y", { duration: 0.35, ease: "power3" });

    const onPointerMove = (event: PointerEvent) => {
      setVisible(true);
      xTo(event.clientX);
      yTo(event.clientY);
    };

    const onPointerOver = (event: PointerEvent) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-cursor]");
      if (!target) {
        setLabel("");
        gsap.to(ring, { scale: 1, duration: 0.35, ease: "power3.out" });
        return;
      }

      setLabel(target.dataset.cursor ?? "");
      gsap.to(ring, { scale: 1.7, duration: 0.35, ease: "power3.out" });
    };

    const onPointerLeave = () => setVisible(false);

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerover", onPointerOver);
    document.documentElement.addEventListener("pointerleave", onPointerLeave);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerover", onPointerOver);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <div
      ref={ringRef}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[60] hidden h-16 w-16 items-center justify-center rounded-full border border-cream/50 bg-ink/20 backdrop-blur-[2px] transition-opacity duration-300 md:flex"
      style={{ opacity: visible ? 1 : 0 }}
    >
      <span className="text-[9px] uppercase tracking-[0.22em] text-cream">{label}</span>
    </div>
  );
}
