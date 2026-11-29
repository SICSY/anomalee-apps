import { useEffect, useRef, useState } from "react";
import { registerGsap, ScrollTrigger } from "@/lib/gsap";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

export function ScrollProgress() {
  const topBarRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [railVisible, setRailVisible] = useState(false);

  useEffect(() => {
    registerGsap();

    const topBar = topBarRef.current;
    const rail = railRef.current;

    const progressTrigger = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        if (topBar) {
          topBar.style.transform = `scaleX(${self.progress})`;
        }
        if (rail) {
          rail.style.transform = `scaleY(${self.progress})`;
        }
      },
    });

    const railTrigger = ScrollTrigger.create({
      start: 120,
      end: "max",
      onToggle: (self) => setRailVisible(self.isActive),
    });

    const sectionTriggers = site.sections
      .map((section, index) => {
        const element = document.getElementById(section.id);
        if (!element) {
          return null;
        }

        return ScrollTrigger.create({
          trigger: element,
          start: "top center",
          end: "bottom center",
          onToggle: (self) => {
            if (self.isActive) {
              setActive(index);
            }
          },
        });
      })
      .filter((trigger): trigger is ScrollTrigger => Boolean(trigger));

    return () => {
      progressTrigger.kill();
      railTrigger.kill();
      sectionTriggers.forEach((trigger) => trigger.kill());
    };
  }, []);

  return (
    <>
      <div
        ref={topBarRef}
        aria-hidden
        className="fixed inset-x-0 top-0 z-50 h-px origin-left scale-x-0 bg-matcha/70"
      />
      <div
        aria-hidden
        className={cn(
          "fixed right-6 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-5 transition-opacity duration-500 [text-shadow:0_1px_6px_rgba(11,9,7,0.95)] lg:flex",
          railVisible ? "opacity-100" : "opacity-0",
        )}
      >
        <div className="relative h-28 w-px bg-cream/15">
          <div ref={railRef} className="absolute inset-0 origin-top scale-y-0 bg-matcha" />
        </div>
        <div className="flex flex-col items-end gap-4">
          {site.sections.map((section, index) => (
            <div key={section.id} className="flex items-center gap-3">
              <span
                className={cn(
                  "text-[10px] uppercase tracking-[0.28em] transition-colors duration-500",
                  active === index ? "text-cream" : "text-cream/35",
                )}
              >
                {section.index}
              </span>
              <span
                className={cn(
                  "h-px transition-all duration-500",
                  active === index ? "w-7 bg-matcha" : "w-3 bg-cream/20",
                )}
              />
              <span
                className={cn(
                  "text-[10px] uppercase tracking-[0.24em] transition-colors duration-500",
                  active === index ? "text-cream" : "text-cream/35",
                )}
              >
                {section.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
