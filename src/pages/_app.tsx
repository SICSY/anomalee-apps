import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { Bricolage_Grotesque, IBM_Plex_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { SmoothScroll } from "@/components/animation/SmoothScroll";
import { Loader } from "@/components/ui/Loader";
import { useState } from "react";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bricolage",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jakarta",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export default function App({ Component, pageProps }: AppProps) {
  const [loaderDone, setLoaderDone] = useState(false);

  return (
    <SmoothScroll>
      <div className={`${bricolage.variable} ${jakarta.variable} ${plexMono.variable} font-sans`}>
        {!loaderDone && <Loader onComplete={() => setLoaderDone(true)} />}
        <Component {...pageProps} />
      </div>
    </SmoothScroll>
  );
}
