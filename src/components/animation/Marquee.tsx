import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

type MarqueeProps = {
  items: string[];
  className?: string;
  itemClassName?: string;
  speed?: number;
};

export function Marquee({ items, className, itemClassName, speed = 34 }: MarqueeProps) {
  return (
    <div className={cn("marquee-paused overflow-hidden", className)}>
      <div
        className="animate-marquee flex w-max"
        style={{ "--marquee-duration": `${speed}s` } as CSSProperties}
      >
        {[0, 1].map((copy) => (
          <div
            key={copy}
            aria-hidden={copy === 1}
            className="flex shrink-0 items-center gap-8 pr-8"
          >
            {items.map((item, index) => (
              <span key={`${copy}-${item}-${index}`} className={cn("flex items-center gap-8", itemClassName)}>
                <span>{item}</span>
                <span className="text-matcha/70" aria-hidden>
                  ✳
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
