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
        <title>anomalee — matcha &amp; coffee bar</title>
        <meta name="description" content={site.description} />
        <meta
          name="keywords"
          content="anomalee, matcha, coffee bar, ceremonial matcha, kopi susu, Majalengka, Rajagaluh Lor, cafe"
        />
        <meta name="author" content="ANOMALEE" />
        <meta name="robots" content="index,follow" />
        <meta property="og:site_name" content="anomalee" />
        <meta property="og:locale" content="id_ID" />
        <meta property="og:title" content="anomalee — matcha & coffee bar" />
        <meta property="og:description" content={site.description} />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="/asset/Matcha-Latte.png" />
        <meta property="og:image:alt" content="ANOMALEE — Matcha & Coffee Bar" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="anomalee — matcha & coffee bar" />
        <meta name="twitter:description" content={site.description} />
        <meta name="twitter:image" content="/asset/Matcha-Latte.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "CafeOrCoffeeShop",
              name: site.displayName,
              description: site.description,
              image: "/asset/Matcha-Latte.png",
              address: {
                "@type": "PostalAddress",
                streetAddress: site.location.address,
                addressLocality: "Rajagaluh Lor",
                addressRegion: "Jawa Barat",
                postalCode: "45472",
                addressCountry: "ID",
              },
              geo: {
                "@type": "GeoCoordinates",
                latitude: site.location.lat,
                longitude: site.location.lng,
              },
              openingHours: "Mo-Su 12:00-21:00",
              sameAs: [site.location.instagramUrl],
            }),
          }}
        />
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
