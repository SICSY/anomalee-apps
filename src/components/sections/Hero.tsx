import { useState, type MouseEvent } from "react";
import { setDrinkPalette, triggerCupStir } from "@/lib/sceneState";
import { getLenis } from "@/components/animation/SmoothScroll";
import { cn } from "@/lib/utils";
import { MaskText } from "@/components/animation/MaskText";
import { Reveal } from "@/components/animation/Reveal";

const heroDrinks = [
  { id: "matcha-latte", label: "Matcha Latte" },
  { id: "aren-latte", label: "Aren Latte" },
  { id: "matcha-strawberry", label: "Strawberry Matcha" },
  { id: "americano", label: "Americano" },
] as const;

export function Hero() {
  const [activeDrink, setActiveDrink] = useState<string>("matcha-latte");

  const scrollTo = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    const lenis = getLenis();
    if (!lenis) {
      return;
    }

    event.preventDefault();
    lenis.scrollTo(href, { offset: -72, duration: 1.4 });
  };

  const selectDrink = (id: string) => {
    setActiveDrink(id);
    setDrinkPalette(id);
  };

  return (
    <section id='hero' data-scene='hero' className='relative flex min-h-[100svh] flex-col justify-between overflow-hidden px-5 pb-8 pt-28 md:px-10 md:pb-10 md:pt-32'>
      <div aria-hidden className='pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_18%_45%,rgba(14,12,10,0.82)_0%,rgba(14,12,10,0.42)_42%,transparent_72%)]' />

      <div className='relative z-10 mx-auto flex w-full max-w-[1600px] flex-1 flex-col justify-center'>
        <div className='max-w-xl'>
          <Reveal delay={0.05}>
            <p className='mb-5 font-mono text-[11px] uppercase tracking-[0.24em] text-matcha'>Tea of Heaven · Rajagaluh Lor</p>
          </Reveal>

          <MaskText as='h1' trigger='mount' split='lines' delay={0.15} stagger={0.09} label='Uji matcha & espresso bar.' className='font-display text-[clamp(3.2rem,7.5vw,6.8rem)] font-bold leading-[0.9] tracking-[-0.045em] text-cream'>
            <span className='block'>Uji matcha</span>
            <span className='block'>&amp; espresso</span>
            <span className='block text-cream/45'>bar.</span>
          </MaskText>

          <Reveal delay={0.45} y={18}>
            <p className='mt-6 max-w-md text-sm leading-relaxed text-cream/70 md:text-[15px]'>Matcha stone-ground dan espresso single origin yang diracik dingin di atas es batu jernih. Tanpa sirup berlebih.</p>

            <div className='mt-8 flex flex-wrap items-center gap-4'>
              <a
                href='#menu'
                onClick={(event) => scrollTo(event, "#menu")}
                data-cursor='menu'
                className='inline-flex items-center gap-3 bg-cream px-6 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-ink transition-colors hover:bg-matcha'
              >
                Lihat Menu
                <span aria-hidden>→</span>
              </a>

              <button
                type='button'
                onClick={() => triggerCupStir(1.25)}
                data-cursor='stir'
                className='inline-flex items-center gap-2 border border-cream/25 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-cream transition-colors hover:border-cream'
              >
                Aduk Gelas
              </button>
            </div>
          </Reveal>
        </div>
      </div>

      <div className='relative z-10 mx-auto flex w-full max-w-[1600px] flex-col justify-between gap-4 border-t border-cream/12 pt-5 sm:flex-row sm:items-center'>
        <div className='flex flex-wrap items-center gap-x-6 gap-y-2'>
          <span className='font-mono text-[10px] uppercase tracking-[0.2em] text-cream/40'>Rasa 3D:</span>
          {heroDrinks.map((drink) => {
            const selected = activeDrink === drink.id;
            return (
              <button
                key={drink.id}
                type='button'
                onClick={() => selectDrink(drink.id)}
                className={cn("border-b pb-0.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors", selected ? "border-matcha text-cream" : "border-transparent text-cream/45 hover:text-cream")}
              >
                {drink.label}
              </button>
            );
          })}
        </div>

        <p className='pointer-events-none font-mono text-[10px] uppercase tracking-[0.16em] text-cream/45'>Drag gelas untuk putar · Klik untuk aduk</p>
      </div>
    </section>
  );
}
