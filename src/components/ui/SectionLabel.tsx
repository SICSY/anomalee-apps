import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SectionLabelProps = {
  index: string;
  children: ReactNode;
  className?: string;
};

export function SectionLabel({ index, children, className }: SectionLabelProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-3 rounded-full border border-cream/12 bg-espresso/60 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-cream/70 backdrop-blur-sm",
        className,
      )}
    >
      <span className="text-matcha">{index}</span>
      <span aria-hidden className="h-3 w-px bg-cream/15" />
      <span>{children}</span>
    </div>
  );
}
