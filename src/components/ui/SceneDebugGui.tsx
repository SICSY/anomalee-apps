import { useState } from "react";
import { resetTuning, setTuning, useSceneTuning, type SceneTuning } from "@/lib/tuningStore";

type SliderConfig = {
  key: keyof SceneTuning;
  label: string;
  min: number;
  max: number;
  step: number;
};

type SliderGroup = {
  group: string;
  items: SliderConfig[];
};

const sliderGroups: SliderGroup[] = [
  {
    group: "Jumlah Objek — Desktop",
    items: [
      { key: "beanCount",    label: "Biji Kopi",    min: 0, max: 1200, step: 10 },
      { key: "blossomCount", label: "Bunga Matcha", min: 0, max: 1200, step: 10 },
    ],
  },
  {
    group: "Jumlah Objek — Mobile",
    items: [
      { key: "beanCountMobile",    label: "Biji Kopi (HP)",    min: 0, max: 400, step: 5 },
      { key: "blossomCountMobile", label: "Bunga Matcha (HP)", min: 0, max: 400, step: 5 },
    ],
  },
  {
    group: "Partikel & Lingkungan",
    items: [
      { key: "powderCount",     label: "Bubuk Matcha",    min: 0,   max: 1500, step: 25   },
      { key: "windSpeed",       label: "Kecepatan Angin", min: 0.1, max: 3.0,  step: 0.05 },
      { key: "spotIntensity",   label: "Spotlight",       min: 10,  max: 160,  step: 5    },
      { key: "ambientIntensity",label: "Ambient",         min: 0,   max: 0.4,  step: 0.01 },
    ],
  },
  {
    group: "Post-Processing",
    items: [
      { key: "dofBokeh",          label: "Blur (Bokeh)",         min: 0,     max: 6,    step: 0.1    },
      { key: "dofFocusDistance",  label: "Jarak Fokus (Cup=6.5)",min: 3.0,   max: 10.0, step: 0.1    },
      { key: "dofFocalLength",    label: "Rentang Fokus",        min: 0.5,   max: 6.0,  step: 0.1    },
      { key: "bloomIntensity",    label: "Bloom Glow",           min: 0,     max: 1.5,  step: 0.05   },
      { key: "chromaticOffset",   label: "Chromatic Lens",       min: 0,     max: 0.005,step: 0.0002 },
      { key: "spiralZoom",        label: "Spiral Zoom",          min: 0,     max: 0.45, step: 0.01   },
      { key: "spiralSpin",        label: "Spiral Spin",          min: 0,     max: 0.5,  step: 0.01   },
      { key: "spiralColorSplit",  label: "Spiral Color",         min: 0,     max: 1.0,  step: 0.02   },
    ],
  },
];

export function SceneDebugGui() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const tuning = useSceneTuning();

  const copyConfig = async () => {
    try {
      const entries = (Object.entries(tuning) as [keyof SceneTuning, number][])
        .map(([k, v]) => `  ${k}: ${v},`)
        .join("\n");
      const code = `export const defaultTuning: SceneTuning = {\n${entries}\n};`;
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div data-no-drag className='fixed bottom-4 right-4 z-[65] flex flex-col items-end font-mono text-[10px]'>
      {open ? (
        <div className='mb-2 w-72 border border-cream/20 bg-ink/90 p-3.5 text-cream shadow-2xl backdrop-blur-md'>
          <div className='mb-3 flex items-center justify-between border-b border-cream/15 pb-2'>
            <span className='uppercase tracking-[0.18em] text-matcha'>Scene Controls</span>
            <div className='flex items-center gap-2'>
              <button type='button' onClick={copyConfig} className='border border-cream/20 px-2 py-0.5 uppercase tracking-[0.12em] text-cream/80 hover:border-matcha hover:text-matcha'>
                {copied ? "Copied" : "Copy"}
              </button>
              <button type='button' onClick={resetTuning} className='border border-cream/20 px-2 py-0.5 uppercase tracking-[0.12em] text-cream/65 hover:border-cream hover:text-cream'>
                Reset
              </button>
            </div>
          </div>

          <div className='max-h-[62vh] space-y-4 overflow-y-auto pr-1'>
            {sliderGroups.map((group) => (
              <div key={group.group}>
                {/* group header */}
                <div className='mb-2 border-b border-cream/10 pb-1'>
                  <span className='text-[9px] uppercase tracking-[0.22em] text-matcha/60'>
                    {group.group}
                  </span>
                </div>
                <div className='space-y-2.5'>
                  {group.items.map((s) => (
                    <label key={s.key} className='block'>
                      <div className='mb-1 flex items-center justify-between text-[10px]'>
                        <span className='text-cream/75'>{s.label}</span>
                        <span className='text-matcha'>{tuning[s.key]}</span>
                      </div>
                      <input
                        type='range'
                        min={s.min}
                        max={s.max}
                        step={s.step}
                        value={tuning[s.key]}
                        onChange={(e) => setTuning({ [s.key]: Number(e.target.value) })}
                        className='h-1 w-full cursor-pointer accent-[#8cab64]'
                      />
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <button type='button' onClick={() => setOpen((v) => !v)} className='border border-cream/25 bg-ink/85 px-3 py-1.5 uppercase tracking-[0.2em] text-cream/85 backdrop-blur-md transition-colors hover:border-matcha hover:text-matcha'>
        {open ? "Tutup GUI" : "GUI Control"}
      </button>
    </div>
  );
}
