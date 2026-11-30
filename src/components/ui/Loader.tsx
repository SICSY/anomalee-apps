"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { gsap, registerGsap } from "@/lib/gsap";

/* ─────────────────────────────────────────────────────────────
   ASSETS TO PRELOAD
   Add / remove entries freely.  "weight" = how heavy it feels
   (used for weighted progress, not mandatory).
───────────────────────────────────────────────────────────── */
const ASSETS: { url: string; type: "glb" | "image" | "font"; weight: number }[] = [
  { url: "/models/biji-kopi.glb",    type: "glb",   weight: 40 },
  { url: "/models/bunga.glb",        type: "glb",   weight: 20 },
  { url: "/asset/Matcha-Latte.png",  type: "image", weight: 5  },
];

/* pre-ping fonts that are already loaded via next/font (weight only) */
const FONT_WEIGHT = 10;

/* ─────────────────────────────────────────────────────────────
   CINEMATIC LABEL LINES  (cycling monospaced subtitles)
───────────────────────────────────────────────────────────── */
const LABELS = [
  "memuat dunia matcha",
  "menghidupkan partikel",
  "menyiapkan cahaya studio",
  "menuangkan biji kopi",
  "kalkulasi fisika jatuh",
  "siap disajikan",
];

/* ─────────────────────────────────────────────────────────────
   HOOK: weighted asset loading
───────────────────────────────────────────────────────────── */
function useAssetLoader(onDone: () => void) {
  const [progress, setProgress] = useState(0);
  const loaded = useRef(0);
  const totalWeight = ASSETS.reduce((s, a) => s + a.weight, 0) + FONT_WEIGHT;

  const tick = useCallback(
    (w: number) => {
      loaded.current += w;
      const p = Math.min(1, loaded.current / totalWeight);
      setProgress(p);
      if (p >= 1) onDone();
    },
    [onDone, totalWeight],
  );

  useEffect(() => {
    // fonts — resolve immediately via document.fonts.ready
    document.fonts.ready.then(() => tick(FONT_WEIGHT));

    // assets
    for (const asset of ASSETS) {
      if (asset.type === "glb" || asset.type === "image") {
        fetch(asset.url, { method: "HEAD" })
          .then(() => tick(asset.weight))
          .catch(() => tick(asset.weight)); // never block on error
      }
    }
    // safety: force complete after 6 s regardless
    const id = setTimeout(() => { loaded.current = totalWeight; setProgress(1); onDone(); }, 6000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return progress;
}

/* ─────────────────────────────────────────────────────────────
   SPIRAL CANVAS (pure CSS-driven, no Three.js dependency)
───────────────────────────────────────────────────────────── */
function SpiralCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let t = 0;

    const draw = () => {
      const W = canvas.width = canvas.offsetWidth * devicePixelRatio;
      const H = canvas.height = canvas.offsetHeight * devicePixelRatio;
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2;
      const turns = 4;
      const maxR = Math.min(W, H) * 0.46;

      ctx.save();
      ctx.globalAlpha = 0.55;

      for (let i = 0; i < 320; i++) {
        const frac = i / 320;
        const angle = frac * turns * Math.PI * 2 + t * 0.6;
        const r = frac * maxR;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        const size = (1 - frac) * 2.2 * devicePixelRatio;
        const alpha = (1 - frac) * 0.9;

        // RGB split dots
        ctx.fillStyle = `rgba(139,171,100,${alpha})`;   // matcha
        ctx.beginPath();
        ctx.arc(x - 1.5 * devicePixelRatio, y, size, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(243,236,223,${alpha * 0.4})`;
        ctx.beginPath();
        ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      t += 0.016;
      rafRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      aria-hidden
    />
  );
}

/* ─────────────────────────────────────────────────────────────
   MAIN LOADER COMPONENT
───────────────────────────────────────────────────────────── */
interface LoaderProps {
  onComplete: () => void;
}

export function Loader({ onComplete }: LoaderProps) {
  const rootRef      = useRef<HTMLDivElement>(null);
  const curtainRef   = useRef<HTMLDivElement>(null);
  const lineRef      = useRef<HTMLDivElement>(null);
  const counterRef   = useRef<HTMLSpanElement>(null);
  const labelRef     = useRef<HTMLSpanElement>(null);
  const wordmarkRef  = useRef<HTMLDivElement>(null);
  const taglineRef   = useRef<HTMLDivElement>(null);
  const scanRef      = useRef<HTMLDivElement>(null);

  const assetsReady  = useRef(false);
  const exiting      = useRef(false);
  const labelIdx     = useRef(0);
  const labelTween   = useRef<gsap.core.Tween | null>(null);

  /* ── cycle label text ── */
  const cycleLabelRef = useRef<() => void>(() => {});
  const cycleLabel = useCallback(() => {
    const el = labelRef.current;
    if (!el || exiting.current) return;
    labelIdx.current = (labelIdx.current + 1) % LABELS.length;
    labelTween.current?.kill();
    labelTween.current = gsap.fromTo(
      el,
      { opacity: 0, y: 6 },
      { opacity: 1, y: 0, duration: 0.4, ease: "power2.out",
        onComplete: () => {
          if (!exiting.current)
            gsap.delayedCall(1.4, () => cycleLabelRef.current());
        },
      },
    );
    el.textContent = LABELS[labelIdx.current];
  }, []);
  useEffect(() => {
    cycleLabelRef.current = cycleLabel;
  }, [cycleLabel]);

  /* ── exit animation → reveal site ── */
  const exit = useCallback(() => {
    if (exiting.current) return;
    exiting.current = true;
    registerGsap();

    const tl = gsap.timeline({ onComplete: onComplete });
    tl.to(scanRef.current,    { scaleX: 0, duration: 0.3, ease: "power3.in" })
      .to(labelRef.current,   { opacity: 0, y: -8, duration: 0.25, ease: "power2.in" }, "<")
      .to(lineRef.current,    { scaleX: 0, transformOrigin: "right center", duration: 0.5, ease: "power3.in" }, "<0.1")
      .to(counterRef.current, { opacity: 0, duration: 0.2 }, "<")
      .to(taglineRef.current, { opacity: 0, y: -10, duration: 0.3, ease: "power2.in" }, "<")
      .to(wordmarkRef.current, {
          clipPath: "inset(0% 100% 0% 0%)",
          duration: 0.55,
          ease: "power3.inOut",
        }, "<0.05")
      // curtain wipe downward
      .fromTo(curtainRef.current,
        { scaleY: 0, transformOrigin: "top center" },
        { scaleY: 1, duration: 0.65, ease: "power4.in" },
        "<0.15",
      )
      .to(rootRef.current, { opacity: 0, duration: 0.25 }, "-=0.05");
  }, [onComplete]);

  /* ── asset loading callback ── */
  const handleDone = useCallback(() => {
    assetsReady.current = true;
  }, []);

  const progress = useAssetLoader(handleDone);

  /* ── animate progress bar + counter ── */
  useEffect(() => {
    if (!lineRef.current || !counterRef.current) return;
    const pct = Math.round(progress * 100);
    gsap.to(lineRef.current, {
      scaleX: progress,
      duration: 0.6,
      ease: "power2.out",
    });
    gsap.to(counterRef.current, {
      textContent: pct,
      duration: 0.6,
      ease: "power2.out",
      snap: { textContent: 1 },
      onUpdate() {
        if (counterRef.current)
          counterRef.current.textContent = Math.round(
            Number(counterRef.current.textContent),
          ).toString().padStart(3, "0");
      },
    });
    if (progress >= 1) {
      gsap.delayedCall(0.5, exit);
    }
  }, [progress, exit]);

  /* ── intro animation ── */
  useEffect(() => {
    registerGsap();

    const ctx = gsap.context(() => {
      // wordmark clip-path reveal
      gsap.fromTo(
        wordmarkRef.current,
        { clipPath: "inset(0% 100% 0% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "power3.out", delay: 0.1 },
      );
      // tagline fade up
      gsap.fromTo(
        taglineRef.current,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.8, ease: "power2.out", delay: 0.5 },
      );
      // first label
      gsap.fromTo(
        labelRef.current,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.5, ease: "power2.out", delay: 0.7,
          onComplete: () => gsap.delayedCall(1.4, cycleLabel),
        },
      );
      // scanline pulse
      gsap.to(scanRef.current, {
        opacity: 0.18,
        yoyo: true,
        repeat: -1,
        duration: 1.1,
        ease: "sine.inOut",
      });
    }, rootRef);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden"
      style={{ background: "#090706" }}
      aria-label="Memuat anomalee"
      role="status"
    >
      {/* ── ambient spiral canvas ── */}
      <div className="absolute inset-0 opacity-30">
        <SpiralCanvas />
      </div>

      {/* ── scanline overlay ── */}
      <div
        ref={scanRef}
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background:
            "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(139,171,100,0.07) 3px, rgba(139,171,100,0.07) 4px)",
          opacity: 0.08,
        }}
      />

      {/* ── curtain (exit wipe) ── */}
      <div
        ref={curtainRef}
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{ background: "#090706", transformOrigin: "top", transform: "scaleY(0)" }}
      />

      {/* ── CENTER CONTENT ── */}
      <div className="relative z-10 flex flex-col items-center gap-6 select-none px-8 text-center">

        {/* wordmark */}
        <div
          ref={wordmarkRef}
          style={{ clipPath: "inset(0% 100% 0% 0%)" }}
        >
          <h1
            className="font-display text-[clamp(3rem,10vw,8rem)] font-semibold leading-none tracking-[-0.04em] text-cream"
            style={{ letterSpacing: "-0.04em" }}
          >
            anomalee
          </h1>
        </div>

        {/* tagline */}
        <div
          ref={taglineRef}
          className="font-mono text-[clamp(0.6rem,1.4vw,0.8rem)] uppercase tracking-[0.3em] text-matcha opacity-0"
        >
          matcha &amp; coffee bar — est. 2024
        </div>

        {/* progress area */}
        <div className="mt-8 flex w-[min(360px,80vw)] flex-col gap-3">
          {/* bar track */}
          <div
            className="relative h-px w-full overflow-hidden"
            style={{ background: "rgba(243,236,223,0.1)" }}
          >
            <div
              ref={lineRef}
              className="absolute inset-0 origin-left"
              style={{
                background: "linear-gradient(90deg, #4f6336, #8cab64, #c8d9a0)",
                transform: "scaleX(0)",
              }}
            />
          </div>

          {/* counter + label row */}
          <div className="flex items-center justify-between">
            <span
              ref={labelRef}
              className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cream/40"
            >
              {LABELS[0]}
            </span>
            <span
              ref={counterRef}
              className="font-mono text-[0.65rem] tabular-nums text-matcha/70"
            >
              000
            </span>
          </div>
        </div>
      </div>

      {/* ── corner decorations ── */}
      <CornerMarks />
    </div>
  );
}

/* tiny corner bracket marks — editorial detail */
function CornerMarks() {
  const style: React.CSSProperties = {
    position: "absolute",
    width: 20,
    height: 20,
    opacity: 0.18,
    borderColor: "rgba(139,171,100,0.6)",
    borderStyle: "solid",
  };
  return (
    <>
      <span aria-hidden style={{ ...style, top: 24, left: 24, borderWidth: "1px 0 0 1px" }} />
      <span aria-hidden style={{ ...style, top: 24, right: 24, borderWidth: "1px 1px 0 0" }} />
      <span aria-hidden style={{ ...style, bottom: 24, left: 24, borderWidth: "0 0 1px 1px" }} />
      <span aria-hidden style={{ ...style, bottom: 24, right: 24, borderWidth: "0 1px 1px 0" }} />
    </>
  );
}
