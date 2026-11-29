import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, registerGsap, SplitText } from "@/lib/gsap";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

type MaskTextProps = {
  as?: "h1" | "h2" | "h3" | "p" | "span" | "div";
  children: ReactNode;
  label?: string;
  className?: string;
  split?: "lines" | "words" | "chars";
  trigger?: "mount" | "scroll";
  start?: string;
  delay?: number;
  duration?: number;
  stagger?: number;
  once?: boolean;
};

export function MaskText({
  as: Tag = "div",
  children,
  label,
  className,
  split = "lines",
  trigger = "scroll",
  start = "top 86%",
  delay = 0,
  duration = 1.1,
  stagger = 0.08,
  once = true,
}: MaskTextProps) {
  const textRef = useRef<HTMLSpanElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      registerGsap();

      const element = textRef.current;
      if (!element || prefersReducedMotion) {
        return;
      }

      const splitText = new SplitText(element, {
        type: split,
        mask: split,
        aria: label ? "hidden" : "auto",
        linesClass: "split-line",
        wordsClass: "split-word",
        charsClass: "split-char",
      });

      const targets =
        split === "lines" ? splitText.lines : split === "words" ? splitText.words : splitText.chars;

      const animation = gsap.from(targets, {
        yPercent: split === "chars" ? 130 : 115,
        rotate: split === "chars" ? 6 : 0,
        duration,
        delay,
        ease: "power4.out",
        stagger,
        scrollTrigger:
          trigger === "scroll"
            ? {
                trigger: element,
                start,
                once,
              }
            : undefined,
      });

      return () => {
        animation.kill();
        splitText.revert();
      };
    },
    {
      scope: textRef,
      dependencies: [prefersReducedMotion, split, trigger, start, delay, duration, stagger, once, label],
    },
  );

  return (
    <Tag className={className}>
      <span ref={textRef} className="block" aria-label={label}>
        {children}
      </span>
    </Tag>
  );
}
