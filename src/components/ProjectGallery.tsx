"use client";

import { useCallback, useState, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";

interface ProjectImage {
  id: string;
  url: string;
}

interface ProjectGalleryProps {
  images: ProjectImage[];
}

export default function ProjectGallery({ images }: ProjectGalleryProps) {
  const [selectedImageIdx, setSelectedImageIdx] = useState<number | null>(null);
  // Portals need document.body, so only render them on the client
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);

  const handleNext = useCallback(() => {
    setSelectedImageIdx((prev) => (prev === null || prev === images.length - 1 ? 0 : prev + 1));
  }, [images.length]);

  const handlePrev = useCallback(() => {
    setSelectedImageIdx((prev) => (prev === null || prev === 0 ? images.length - 1 : prev - 1));
  }, [images.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedImageIdx(null);
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };

    if (selectedImageIdx !== null) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "auto";
    };
  }, [selectedImageIdx, handleNext, handlePrev]);

  return (
    <div>
      <h2 className="label-comment font-mono text-sm lowercase text-slate-500 mb-8">Screens · {images.length}</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {images.map((img, i) => (
          <button
            key={img.id}
            onClick={() => setSelectedImageIdx(i)}
            aria-label={`Open screenshot ${i + 1}`}
            className="relative aspect-[16/10] border border-rule bg-surface overflow-hidden cursor-zoom-in"
          >
            <Image src={img.url} alt="" fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover object-top" />
          </button>
        ))}
      </div>

      {mounted && selectedImageIdx !== null && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[200] flex flex-col bg-background/95 p-4 md:p-10"
          onClick={() => setSelectedImageIdx(null)}
        >
          <div className="flex items-center justify-between gap-4 pb-4 font-mono text-xs" onClick={(e) => e.stopPropagation()}>
            <span className="text-slate-500">{selectedImageIdx + 1} / {images.length}</span>
            <div className="flex gap-6">
              {images.length > 1 && (
                <>
                  <button onClick={handlePrev} className="text-slate-500 hover:text-foreground">← Prev</button>
                  <button onClick={handleNext} className="text-slate-500 hover:text-foreground">Next →</button>
                </>
              )}
              <button onClick={() => setSelectedImageIdx(null)} className="text-foreground">Close</button>
            </div>
          </div>
          <div className="relative flex-1" onClick={(e) => e.stopPropagation()}>
            <Image src={images[selectedImageIdx].url} alt={`Screenshot ${selectedImageIdx + 1}`} fill className="object-contain" priority />
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
