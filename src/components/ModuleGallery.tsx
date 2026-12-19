"use client";

import { useCallback, useState, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ProjectModule } from "@/data/types";

interface ModuleGalleryProps {
  module: ProjectModule;
}

export default function ModuleGallery({ module }: ModuleGalleryProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  // Portals need document.body, so only render them on the client
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);

  // If there's an images array, use it. Otherwise, fallback to the single image.
  const images = module.images && module.images.length > 0
    ? module.images
    : module.image ? [module.image] : [];

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  }, [images.length]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  }, [images.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "Escape") setIsOpen(false);
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "auto";
    };
  }, [isOpen, handleNext, handlePrev]);

  if (images.length === 0) {
    return (
      <div className="aspect-[16/10] border border-dashed border-rule-strong flex items-center justify-center font-mono text-xs text-slate-500">
        No screenshot
      </div>
    );
  }

  return (
    <>
      <figure>
        <button
          onClick={() => { setCurrentIndex(0); setIsOpen(true); }}
          aria-label={`Open ${module.title} screenshots`}
          className="relative block w-full aspect-[16/10] border border-rule bg-surface overflow-hidden cursor-zoom-in"
        >
          <Image src={images[0]} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-top" />
        </button>
        {images.length > 1 && (
          <figcaption className="mt-2 font-mono text-xs text-slate-500">{images.length} screenshots</figcaption>
        )}
      </figure>

      {mounted && isOpen && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={module.title}
          className="fixed inset-0 z-[200] flex flex-col bg-background/95 p-4 md:p-10"
          onClick={() => setIsOpen(false)}
        >
          <div className="flex items-center justify-between gap-4 pb-4" onClick={(e) => e.stopPropagation()}>
            <p className="font-display text-xl">
              {module.title}
              {images.length > 1 && <span className="ml-3 font-mono text-xs text-slate-500">{currentIndex + 1} / {images.length}</span>}
            </p>
            <div className="flex gap-6 font-mono text-xs">
              {images.length > 1 && (
                <>
                  <button onClick={handlePrev} className="text-slate-500 hover:text-foreground">← Prev</button>
                  <button onClick={handleNext} className="text-slate-500 hover:text-foreground">Next →</button>
                </>
              )}
              <button onClick={() => setIsOpen(false)} className="text-foreground">Close</button>
            </div>
          </div>
          <div className="relative flex-1" onClick={(e) => e.stopPropagation()}>
            <Image src={images[currentIndex]} alt={`${module.title} screenshot ${currentIndex + 1}`} fill className="object-contain" priority />
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
