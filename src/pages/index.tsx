import Head from "next/head";
import dynamic from "next/dynamic";
import { site } from "@/lib/site";
import { Navbar } from "@/components/ui/Navbar";
import { NoiseOverlay } from "@/components/ui/NoiseOverlay";
import { Cursor } from "@/components/ui/Cursor";
import { ScrollProgress } from "@/components/animation/ScrollProgress";
import { SceneDebugGui } from "@/components/ui/SceneDebugGui";
import { Hero } from "@/components/sections/Hero";
import { Ritual } from "@/components/sections/Ritual";
import { Menu } from "@/components/sections/Menu";
import { Location } from "@/components/sections/Location";

const Scene = dynamic(() => import("@/components/three/Scene"), {
  ssr: false,
  loading: () => <div aria-hidden className="fixed inset-0 z-0 bg-ink" />,
});

export default function Home() {
  return (
    <>
      <Head>
        <title>anomalee — matcha & coffee</title>
        <meta name="description" content={site.description} />
        <meta name="theme-color" content="#120e0b" />
        <meta name="robots" content="index,follow" />
        <meta property="og:title" content="anomalee — matcha & coffee" />
        <meta property="og:description" content={site.description} />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="/asset/Matcha-Latte.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="anomalee — matcha & coffee" />
        <meta name="twitter:description" content={site.description} />
      </Head>

      <a
        href="#main"
        className="sr-only z-[70] rounded-full bg-cream px-5 py-3 font-mono text-xs uppercase tracking-[0.2em] text-ink focus:not-sr-only focus:fixed focus:left-5 focus:top-5"
      >
        Lewati ke konten
      </a>

      <div className="fixed inset-0 z-0">
        <Scene />
      </div>

      <NoiseOverlay />
      <Navbar />
      <ScrollProgress />
      <Cursor />
      {process.env.NODE_ENV === "development" ? <SceneDebugGui /> : null}

      <main id="main" className="relative z-10">
        <Hero />
        <Ritual />
        <Menu />
        <Location />
      </main>
    </>
  );
}
