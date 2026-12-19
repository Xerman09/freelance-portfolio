"use client";

import { useState, useEffect, useRef, useLayoutEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { cn } from "@/lib/utils";
import type { ProjectModule } from "@/data/types";

import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export default function HomeHealthFeatures({ modules }: { modules: ProjectModule[] }) {
  const [activeModule, setActiveModule] = useState(0);
  const [selectedModule, setSelectedModule] = useState<ProjectModule | null>(null);
  // Portals need document.body, so only render them on the client
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);

  const sectionRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);

  // Setup Modals & Keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedModule(null);
    };
    if (selectedModule) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "auto";
    };
  }, [selectedModule]);

  // Setup GSAP & Lenis
  useLayoutEffect(() => {
    if (!modules || modules.length === 0) return;

    // Initialize Lenis for smooth scroll
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });
    lenisRef.current = lenis;

    // Sync Lenis with GSAP ScrollTrigger
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    // GSAP ScrollTrigger for horizontal sections
    const ctx = gsap.context(() => {
      const section = sectionRef.current;
      const track = document.querySelector('.horizontal-track') as HTMLElement;
      const panels = gsap.utils.toArray<HTMLElement>('.horizontal-panel');

      if (!section || !track || panels.length === 0) return;

      const st = ScrollTrigger.create({
        trigger: section,
        pin: true,
        scrub: 1,
        end: () => "+=" + (window.innerWidth * panels.length),
        animation: gsap.to(track, {
          x: () => -(track.scrollWidth - section.clientWidth + (section.clientWidth > 768 ? 96 : 64)), // Adjust for sidebar width (24rem or 16rem in Tailwind)
          ease: "none",
        }),
        onUpdate: (self) => {
          const progress = self.progress;
          const index = Math.min(
            Math.max(Math.round(progress * (panels.length - 1)), 0),
            panels.length - 1
          );
          setActiveModule(index);
        }
      });

      scrollTriggerRef.current = st;
    });

    return () => {
      ctx.revert();
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [modules]);

  const scrollToModule = (index: number) => {
    if (scrollTriggerRef.current && lenisRef.current) {
      const st = scrollTriggerRef.current;
      const progress = index / (modules.length - 1);
      const scrollPos = st.start + (st.end - st.start) * progress;
      lenisRef.current.scrollTo(scrollPos, { duration: 1.2 });
    }
  };

  if (!modules || modules.length === 0) return null;

  return (
    <>
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="border-t border-rule pt-14 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <h2 className="label-comment font-mono text-sm lowercase text-slate-500">What it does · {modules.length} modules</h2>
          <p className="text-sm text-slate-500">Scroll to move through each module.</p>
        </div>
      </div>

      {/* Pinned horizontal tour of the modules */}
      <div ref={sectionRef} className="w-full h-screen relative overflow-hidden flex border-y border-rule bg-background">

        {/* Module index */}
        <nav aria-label="Modules" className="w-16 md:w-24 shrink-0 h-full border-r border-rule z-50 flex flex-col justify-center items-stretch pt-14">
          {modules.map((mod, i) => (
            <button
              key={mod.id}
              onClick={() => scrollToModule(i)}
              title={mod.title}
              aria-label={mod.title}
              aria-current={activeModule === i ? "true" : undefined}
              className={cn(
                "py-2.5 font-mono text-xs border-l-2 transition-colors",
                activeModule === i
                  ? "border-accent text-foreground"
                  : "border-transparent text-slate-500 hover:text-foreground"
              )}
            >
              {String(i + 1).padStart(2, "0")}
            </button>
          ))}
        </nav>

        <div className="flex-1 h-full overflow-hidden relative">
          <div className="horizontal-track flex h-full absolute left-0 top-0 w-max">
            {modules.map((mod, i) => (
              <div
                key={mod.id}
                className="horizontal-panel w-[calc(100vw-4rem)] md:w-[calc(100vw-6rem)] h-full shrink-0 flex items-center px-6 md:px-14 lg:px-20 pt-20 pb-8"
              >
                <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-8 lg:gap-16 items-center">
                  <div className="order-2 lg:order-1">
                    <p className="font-mono text-xs text-slate-500 mb-4">
                      {String(i + 1).padStart(2, "0")} / {String(modules.length).padStart(2, "0")}
                    </p>
                    <h3 className="font-display text-3xl md:text-5xl leading-[1.02]">{mod.title}</h3>
                    <p className="mt-5 text-lg text-slate-400 leading-relaxed max-w-xl">{mod.description}</p>
                    {mod.image && (
                      <button onClick={() => setSelectedModule(mod)} className="ink-link mt-6 text-sm">
                        View full screenshot
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => mod.image && setSelectedModule(mod)}
                    disabled={!mod.image}
                    aria-label={`Enlarge ${mod.title} screenshot`}
                    className="order-1 lg:order-2 relative w-full h-[34vh] lg:h-[58vh] border border-rule bg-surface overflow-hidden cursor-zoom-in disabled:cursor-default"
                  >
                    {mod.image ? (
                      <Image src={mod.image} alt="" fill sizes="(min-width: 1024px) 60vw, 90vw" className="object-cover object-top" />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center font-mono text-xs text-slate-500">No screenshot</span>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {mounted && selectedModule && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedModule.title}
          className="fixed inset-0 z-[200] flex flex-col bg-background/95 p-4 md:p-10"
          onClick={() => setSelectedModule(null)}
        >
          <div className="flex items-center justify-between gap-4 pb-4">
            <p className="font-display text-xl">{selectedModule.title}</p>
            <button onClick={() => setSelectedModule(null)} className="font-mono text-xs text-foreground">Close</button>
          </div>
          {selectedModule.image && (
            <div className="relative flex-1" onClick={(e) => e.stopPropagation()}>
              <Image src={selectedModule.image} alt={selectedModule.title} fill className="object-contain" priority />
            </div>
          )}
        </div>,
        document.body
      )}
    </>
  );
}
