import { getLenis } from "@/components/animation/SmoothScroll";
import { mapDirectionsUrl, mapEmbedUrl, site } from "@/lib/site";
import { MaskText } from "@/components/animation/MaskText";
import { Reveal } from "@/components/animation/Reveal";
import { LocalTime } from "@/components/ui/LocalTime";

const info = [
  { label: "Alamat", value: site.location.address },
  { label: "Jam buka", value: site.location.hours },
  { label: "Instagram", value: site.location.instagram },
  {
    label: "Koordinat",
    value: `${site.location.lat}, ${site.location.lng}`,
  },
];

export function Location() {
  const backToTop = () => {
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(0, { duration: 1.4 });
      return;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section
      id="kunjungi"
      data-scene="location"
      className="relative overflow-hidden border-t border-cream/10 px-5 pb-12 pt-24 md:px-10 md:pt-32"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_75%_40%,rgba(14,12,10,0.88)_0%,rgba(14,12,10,0.58)_55%,rgba(14,12,10,0.9)_100%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1600px]">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <Reveal>
              <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.22em] text-matcha">
                03 — Kunjungi
              </p>
            </Reveal>

            <MaskText
              as="h2"
              label="Mampir ke bar Jakarta."
              split="lines"
              stagger={0.09}
              className="max-w-[13ch] font-display text-[clamp(2.4rem,4.8vw,4.4rem)] font-bold leading-[0.94] tracking-[-0.04em] text-cream"
            >
              <span className="block">Mampir ke bar</span>
              <span className="block text-cream/55">Jakarta.</span>
            </MaskText>

            <Reveal selector="[data-info]" delay={0.1} className="mt-10 border-t border-cream/15">
              {info.map((item) => (
                <div
                  key={item.label}
                  data-info
                  className="grid grid-cols-[110px_1fr] gap-4 border-b border-cream/12 py-4"
                >
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-cream/40">
                    {item.label}
                  </span>
                  <span className="text-xs leading-relaxed text-cream/85 md:text-sm">
                    {item.value}
                  </span>
                </div>
              ))}
            </Reveal>

            <Reveal delay={0.2} className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href={mapDirectionsUrl}
                target="_blank"
                rel="noreferrer noopener"
                data-cursor="open"
                className="inline-flex items-center gap-3 bg-cream px-6 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-ink transition-colors hover:bg-matcha"
              >
                Google Maps
                <span aria-hidden>↗</span>
              </a>
              <a
                href={site.location.instagramUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-2 border border-cream/25 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-cream/80 transition-colors hover:border-cream hover:text-cream"
              >
                {site.location.instagram}
              </a>
            </Reveal>
          </div>

          <Reveal delay={0.1} y={24} className="relative">
            <div className="relative aspect-[4/4.5] w-full overflow-hidden border border-cream/15 bg-espresso sm:aspect-[5/4] lg:aspect-auto lg:h-[500px]">
              <iframe
                title="Lokasi anomalee di Jakarta"
                src={mapEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                className="absolute inset-0 h-full w-full border-0 grayscale-[0.9] sepia-[0.14] contrast-[0.95] brightness-[0.92]"
              />

              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(14,12,10,0.35)_0%,transparent_25%,transparent_72%,rgba(14,12,10,0.45)_100%)]"
              />

              <div className="pointer-events-none absolute bottom-4 right-4 border border-cream/20 bg-ink/85 px-3.5 py-2 text-right font-mono text-[10px] uppercase leading-relaxed tracking-[0.18em] text-cream/85 backdrop-blur-md">
                <span>Buka setiap hari</span>
                <br />
                <LocalTime />
              </div>
            </div>
          </Reveal>
        </div>

        <footer className="mt-20 border-t border-cream/12 pt-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-baseline gap-3">
              <p className="font-display text-xl font-bold tracking-[-0.04em] text-cream">
                ANOMALEE
              </p>
              <span className="text-xs text-cream/50">喫茶店 · Tea of Heaven</span>
            </div>

            <div className="flex flex-wrap items-center gap-6 font-mono text-[10px] uppercase tracking-[0.2em] text-cream/55">
              {site.nav.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="transition-colors hover:text-cream"
                >
                  {item.label}
                </a>
              ))}
              <button
                type="button"
                onClick={backToTop}
                className="text-matcha transition-colors hover:text-cream"
              >
                Ke atas ↑
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2 border-t border-cream/8 pt-5 font-mono text-[10px] uppercase tracking-[0.18em] text-cream/40 sm:flex-row sm:items-center sm:justify-between">
            <span>© 2024–2026 ANOMALEE. All rights reserved.</span>
            <span>
              Developed by{" "}
              <a
                href="https://www.instagram.com/humaini_09/"
                target="_blank"
                rel="noreferrer noopener"
                className="text-cream/70 transition-colors hover:text-matcha"
              >
                @humaini_09
              </a>
            </span>
          </div>
        </footer>
      </div>
    </section>
  );
}
