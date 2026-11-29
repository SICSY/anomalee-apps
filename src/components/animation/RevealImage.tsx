import { useRef } from "react";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import { gsap, registerGsap } from "@/lib/gsap";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

type RevealImageProps = {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  sizes?: string;
  priority?: boolean;
  parallax?: number;
  delay?: number;
  accent?: string;
};

export function RevealImage({
  src,
  alt,
  className,
  imageClassName,
  sizes = "(max-width: 768px) 80vw, 40vw",
  priority = false,
  parallax = 8,
  delay = 0,
  accent = "#8fa36b",
}: RevealImageProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const parallaxRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      registerGsap();

      if (prefersReducedMotion) {
        return;
      }

      const wrapper = wrapperRef.current;
      const reveal = revealRef.current;
      const image = imageRef.current;
      const parallaxLayer = parallaxRef.current;

      if (!wrapper || !reveal || !image) {
        return;
      }

      const timeline = gsap.timeline({
        delay,
        scrollTrigger: {
          trigger: wrapper,
          start: "top 88%",
          once: true,
        },
      });

      timeline
        .fromTo(
          reveal,
          { clipPath: "inset(100% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 1.45, ease: "power4.out" },
        )
        .fromTo(image, { scale: 1.14 }, { scale: 1, duration: 1.45, ease: "power4.out" }, 0);

      const parallaxTween =
        parallaxLayer && parallax !== 0
          ? gsap.fromTo(
              parallaxLayer,
              { yPercent: -parallax },
              {
                yPercent: parallax,
                ease: "none",
                scrollTrigger: {
                  trigger: wrapper,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: true,
                },
              },
            )
          : null;

      return () => {
        timeline.kill();
        parallaxTween?.kill();
      };
    },
    {
      scope: wrapperRef,
      dependencies: [prefersReducedMotion, delay, parallax],
    },
  );

  return (
    <div ref={wrapperRef} className={cn("relative", className)}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-[12%] rounded-full blur-3xl"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${accent}33 0%, transparent 68%)`,
        }}
      />
      <div ref={parallaxRef} className="relative h-full w-full">
        <div ref={revealRef} className="grain-surface relative h-full w-full">
          <Image
            ref={imageRef}
            src={src}
            alt={alt}
            fill
            priority={priority}
            sizes={sizes}
            quality={90}
            className={cn(
              "object-contain drop-shadow-[0_35px_70px_rgba(0,0,0,0.45)]",
              imageClassName,
            )}
          />
        </div>
      </div>
    </div>
  );
}
