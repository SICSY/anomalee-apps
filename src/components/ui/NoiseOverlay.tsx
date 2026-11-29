const noiseTexture =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

export function NoiseOverlay() {
  return (
    <>
      <div
        aria-hidden
        className="grain-anim pointer-events-none fixed inset-0 z-40 opacity-[0.055] mix-blend-soft-light"
        style={{
          backgroundImage: noiseTexture,
          backgroundSize: "180px 180px",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-40 bg-[radial-gradient(ellipse_at_center,transparent_42%,rgba(0,0,0,0.52)_100%)]"
      />
    </>
  );
}
