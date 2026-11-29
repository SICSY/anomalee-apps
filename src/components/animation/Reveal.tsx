import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, registerGsap } from "@/lib/gsap";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

type RevealProps = {
  children: ReactNode;
  className?: string;
  selector?: string;
  delay?: number;
  y?: number;
  stagger?: number;
  start?: string;
  once?: boolean;
};

export function Reveal({
  children,
  className,
  selector,
  delay = 0,
  y = 36,
  stagger = 0.08,
  start = "top 88%",
  once = true,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      registerGsap();

      if (prefersReducedMotion || !ref.current) {
        return;
      }

      const targets = selector
        ? Array.from(ref.current.querySelectorAll<HTMLElement>(selector))
        : [ref.current];

      if (!targets.length) {
        return;
      }

      const tween = gsap.from(targets, {
        opacity: 0,
        y,
        duration: 1,
        delay,
        ease: "power3.out",
        stagger: selector ? stagger : 0,
        scrollTrigger: {
          trigger: ref.current,
          start,
          once,
        },
      });

      return () => tween.kill();
    },
    {
      scope: ref,
      dependencies: [prefersReducedMotion, selector, delay, y, stagger, start, once],
    },
  );

  return (
    <div ref={ref} className={cn(className)}>
      {children}
    </div>
  );
}
