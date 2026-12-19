"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { ProjectModule } from "@/data/types";

export default function MobileModulesGrid({
  modules,
}: {
  modules: ProjectModule[];
}) {
  const stripRef = useRef<HTMLDivElement>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const activeModule =
    lightboxIndex !== null ? modules[lightboxIndex] ?? null : null;

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((i) =>
          i === null ? 0 : (i + 1) % modules.length
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((i) =>
          i === null ? 0 : (i - 1 + modules.length) % modules.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, modules.length]);

  const scrollStrip = (direction: -1 | 1) => {
    const el = stripRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 320, behavior: "smooth" });
  };

  return (
    <>
      <div className="mt-4 flex items-center justify-between gap-4">
        <p className="font-mono text-xs text-slate-400">
          {modules.length} screens · Scroll or click any frame to inspect
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollStrip(-1)}
            aria-label="Scroll screens left"
            className="border border-rule-strong bg-surface/60 p-1.5 text-slate-300 hover:border-accent hover:text-accent transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollStrip(1)}
            aria-label="Scroll screens right"
            className="border border-rule-strong bg-surface/60 p-1.5 text-slate-300 hover:border-accent hover:text-accent transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Horizontal scrollable phone strip */}
      <div
        ref={stripRef}
        className="mt-6 overflow-x-auto snap-x snap-mandatory no-scrollbar border-y border-rule py-6"
      >
        <ol className="flex gap-5 w-max">
          {modules.map((mod, i) => {
            const num = String(i + 1).padStart(2, "0");
            return (
              <li
                key={mod.id}
                className="w-[76vw] sm:w-[260px] shrink-0 snap-start flex flex-col"
              >
                {mod.image && (
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(i)}
                    aria-label={`Inspect ${mod.title}`}
                    className="group relative aspect-[390/844] w-full overflow-hidden border border-rule-strong hover:border-accent bg-white cursor-zoom-in focus:outline-none transition-colors"
                  >
                    <Image
                      src={mod.image}
                      alt={mod.title}
                      fill
                      sizes="250px"
                      className={
                        mod.image.includes("usintellix-health")
                          ? "object-contain p-2 dark:brightness-[0.94] group-hover:brightness-100 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
                          : "object-cover object-top dark:brightness-[0.94] group-hover:brightness-100 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
                      }
                    />
                  </button>
                )}

                <div className="mt-3.5 pr-2">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-xs text-accent shrink-0">
                      {num}
                    </span>
                    <h3 className="text-sm font-semibold text-foreground leading-snug">
                      {mod.title}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                    {mod.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Clean Lightbox */}
      {activeModule && activeModule.image && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeModule.title}
          onClick={() => setLightboxIndex(null)}
          className="page-enter fixed inset-0 z-[70] flex flex-col items-center justify-between bg-background/95 p-5 md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl flex items-center justify-between gap-4 font-mono text-xs text-slate-400"
          >
            <span>
              <span className="text-accent">
                {String((lightboxIndex ?? 0) + 1).padStart(2, "0")}
              </span>{" "}
              / {String(modules.length).padStart(2, "0")} · {activeModule.title}
            </span>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="inline-flex items-center gap-1.5 text-foreground hover:text-accent transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Close
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex-1 w-full max-w-4xl flex items-center justify-center my-4 min-h-0"
          >
            {modules.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((i) =>
                    i === null
                      ? 0
                      : (i - 1 + modules.length) % modules.length
                  )
                }
                aria-label="Previous screen"
                className="absolute left-0 md:left-4 z-10 border border-rule-strong bg-surface/90 p-2.5 text-foreground hover:border-accent hover:text-accent transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <div className="relative h-[68vh] w-full max-w-sm border border-rule-strong bg-background">
              <Image
                src={activeModule.image}
                alt={activeModule.title}
                fill
                sizes="400px"
                className="object-contain p-2"
              />
            </div>

            {modules.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((i) =>
                    i === null ? 0 : (i + 1) % modules.length
                  )
                }
                aria-label="Next screen"
                className="absolute right-0 md:right-4 z-10 border border-rule-strong bg-surface/90 p-2.5 text-foreground hover:border-accent hover:text-accent transition-colors cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          <p
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl border-t border-rule pt-4 text-xs md:text-sm text-slate-300 text-center"
          >
            {activeModule.description}
          </p>
        </div>
      )}
    </>
  );
}
