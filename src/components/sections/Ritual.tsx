import { MaskText } from "@/components/animation/MaskText";
import { Reveal } from "@/components/animation/Reveal";
import { RevealImage } from "@/components/animation/RevealImage";

const specs = [
  { label: "Matcha", spec: "First-harvest Uji · 80°C", detail: "Digiling batu dalam batch kecil, dikocok dengan chasen sebelum dituang ke susu dingin." },
  { label: "Kopi", spec: "Single Origin · 93°C", detail: "Ekstraksi double shot dengan body bersih, dipadukan gula aren cair racikan sendiri." },
  { label: "Es", spec: "Slow-Melt Clear Cube", detail: "Es batu padat dengan pencairan lambat menjaga keseimbangan rasa sampai tegukan akhir." },
];

export function Ritual() {
  return (
    <section
      id="ritual"
      data-scene="ritual"
      className="relative overflow-hidden border-t border-cream/10 px-5 py-24 md:px-10 md:py-32"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_48%,rgba(14,12,10,0.88)_0%,rgba(14,12,10,0.52)_45%,transparent_75%)]"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-[1600px] items-center gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20">
        <div className="order-2 grid grid-cols-2 gap-4 sm:gap-6 lg:order-1">
          <div>
            <RevealImage
              src="/asset/Matcha-Latte.png"
              alt="Matcha Latte anomalee"
              sizes="(max-width: 768px) 45vw, 24vw"
              className="aspect-[3/4] w-full border border-cream/10"
              accent="#8cab64"
              parallax={0}
            />
            <p className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-cream/50">
              Matcha Latte — 80°C
            </p>
          </div>

          <div className="pt-8">
            <RevealImage
              src="/asset/Kopi Susu.png"
              alt="Kopi Susu anomalee"
              sizes="(max-width: 768px) 45vw, 24vw"
              className="aspect-[3/4] w-full border border-cream/10"
              accent="#c87d55"
              delay={0.12}
              parallax={0}
            />
            <p className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-cream/50">
              Kopi Susu — 93°C
            </p>
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <Reveal>
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.22em] text-matcha">
              01 — Seduhan
            </p>
          </Reveal>

          <MaskText
            as="h2"
            label="Presisi suhu, rasa yang jujur."
            split="lines"
            stagger={0.09}
            className="max-w-[14ch] font-display text-[clamp(2.4rem,4.8vw,4.4rem)] font-bold leading-[0.94] tracking-[-0.04em] text-cream"
          >
            <span className="block">Presisi suhu,</span>
            <span className="block text-cream/55">rasa yang jujur.</span>
          </MaskText>

          <Reveal selector="[data-spec-row]" delay={0.15} className="mt-10 border-t border-cream/15">
            {specs.map((item) => (
              <div
                key={item.label}
                data-spec-row
                className="grid gap-2 border-b border-cream/12 py-5 sm:grid-cols-[120px_1fr] sm:gap-6"
              >
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-matcha">
                  {item.label}
                </span>
                <div>
                  <p className="font-display text-base font-semibold text-cream">{item.spec}</p>
                  <p className="mt-1 text-xs leading-relaxed text-cream/60 md:text-sm">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
