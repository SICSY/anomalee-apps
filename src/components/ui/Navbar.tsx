import { useEffect, useState, type MouseEvent } from "react";
import Image from "next/image";
import { registerGsap, ScrollTrigger } from "@/lib/gsap";
import { site } from "@/lib/site";
import { getLenis } from "@/components/animation/SmoothScroll";
import { cn } from "@/lib/utils";
import { LocalTime } from "@/components/ui/LocalTime";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    registerGsap();

    const trigger = ScrollTrigger.create({
      start: 80,
      end: "max",
      onToggle: (self) => setScrolled(self.isActive),
    });

    return () => trigger.kill();
  }, []);

  const handleAnchor = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    const lenis = getLenis();
    if (!lenis) {
      return;
    }

    event.preventDefault();
    lenis.scrollTo(href, { offset: -72, duration: 1.4 });
  };

  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-all duration-500", scrolled ? "border-b border-cream/12 bg-ink/85 backdrop-blur-md" : "border-b border-transparent bg-transparent")}>
      <nav className='mx-auto flex w-full max-w-[1600px] items-center justify-between px-5 py-4 md:px-10 md:py-5'>
        <a href='#hero' onClick={(event) => handleAnchor(event, "#hero")} data-cursor='top' className='flex items-center gap-2.5'>
          <Image src='/icon.svg' alt='ANOMALEE logo' width={24} height={24} className='h-6 w-6 rounded-md' />
          <span className='font-display text-xl font-bold tracking-[-0.04em] text-cream md:text-2xl'>ANOMALEE</span>
          <span className='text-xs tracking-[0.14em] text-cream/55'>喫茶店</span>
        </a>

        <div className='hidden items-center gap-10 md:flex'>
          {site.nav.map((item) => (
            <a key={item.href} href={item.href} onClick={(event) => handleAnchor(event, item.href)} data-cursor='go' className='text-xs uppercase tracking-[0.2em] text-cream/65 transition-colors hover:text-cream'>
              {item.label}
            </a>
          ))}
        </div>

        <div className='flex items-center gap-4'>
          <div className='hidden items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-cream/50 sm:flex'>
            <span>Rajagaluh Lor</span>
            <span aria-hidden className='text-cream/25'>
              ·
            </span>
            <LocalTime />
          </div>
          <a href='#menu' onClick={(event) => handleAnchor(event, "#menu")} className='border border-cream/25 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-cream transition-colors hover:border-cream md:hidden'>
            Menu
          </a>
        </div>
      </nav>
    </header>
  );
}
