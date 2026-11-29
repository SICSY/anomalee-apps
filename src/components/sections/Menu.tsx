import { useMemo, useState } from "react";
import { products, type ProductCategory } from "@/lib/products";
import { setDrinkPalette } from "@/lib/sceneState";
import { cn, pad } from "@/lib/utils";
import { MaskText } from "@/components/animation/MaskText";
import { Reveal } from "@/components/animation/Reveal";
import { RevealImage } from "@/components/animation/RevealImage";

type Filter = "all" | ProductCategory;

const filters: { key: Filter; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "matcha", label: "Matcha" },
  { key: "coffee", label: "Coffee" },
];

export function Menu() {
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string>("matcha-latte");

  const visibleProducts = useMemo(() => {
    if (filter === "all") {
      return products;
    }
    return products.filter((item) => item.category === filter);
  }, [filter]);

  const handlePreview = (id: string) => {
    setSelectedId(id);
    setDrinkPalette(id);
  };

  return (
    <section
      id="menu"
      data-scene="menu"
      className="relative overflow-hidden border-t border-cream/10 px-5 py-24 md:px-10 md:py-32"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_25%_35%,rgba(14,12,10,0.88)_0%,rgba(14,12,10,0.62)_55%,rgba(14,12,10,0.88)_100%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1600px]">
        <div className="flex flex-col gap-6 border-b border-cream/15 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <Reveal>
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.22em] text-matcha">
                02 — Daftar Menu
              </p>
            </Reveal>
            <MaskText
              as="h2"
              label="Racikan harian."
              split="lines"
              stagger={0.09}
              className="font-display text-[clamp(2.4rem,4.8vw,4.4rem)] font-bold leading-[0.94] tracking-[-0.04em] text-cream"
            >
              <span className="block">Racikan harian.</span>
            </MaskText>
          </div>

          <div className="flex items-center gap-6">
            {filters.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                className={cn(
                  "border-b pb-1 font-mono text-[11px] uppercase tracking-[0.18em] transition-colors",
                  filter === item.key
                    ? "border-matcha text-cream"
                    : "border-transparent text-cream/45 hover:text-cream",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 border-b border-cream/12 sm:grid-cols-2 lg:grid-cols-4">
          {visibleProducts.map((product, index) => {
            const isActive = selectedId === product.id;

            return (
              <button
                key={product.id}
                type="button"
                onClick={() => handlePreview(product.id)}
                data-cursor="preview"
                className={cn(
                  "group relative flex flex-col border-b border-cream/12 p-5 text-left transition-colors sm:border-r sm:last:border-r-0",
                  isActive ? "bg-cream/[0.04]" : "hover:bg-cream/[0.025]",
                )}
              >
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                  <span className={isActive ? "text-matcha" : "text-cream/40"}>
                    {pad(index + 1)}
                  </span>
                  <span className="text-cream/70">{product.price}</span>
                </div>

                <div className="my-5 flex aspect-[4/4.4] w-full items-center justify-center overflow-hidden">
                  <RevealImage
                    src={product.image}
                    alt={`${product.name} anomalee`}
                    sizes="(max-width: 640px) 80vw, (max-width: 1024px) 40vw, 22vw"
                    className="h-[88%] w-[82%] transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:scale-[1.04]"
                    accent={product.accent}
                    parallax={0}
                  />
                </div>

                <div className="mt-auto">
                  <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-cream">
                    {product.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-cream/55">
                    {product.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
