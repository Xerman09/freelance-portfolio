"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import type { Project } from "@/data/types";

const MAX_SHOTS = 8;
const CYCLE_MS = 1500;

// Every distinct image the project has, cover first
export function shotsOf(project: Project): string[] {
  const all = [
    project.image,
    ...(project.images ?? []).map((i) => i.url),
    ...(project.modules ?? []).flatMap((m) => [m.image, ...(m.images ?? [])]),
  ].filter((src): src is string => Boolean(src));
  return [...new Set(all)].slice(0, MAX_SHOTS);
}

// Shown when a project has no working image: what it contains, rather than an empty box
function CoverFallback({ project }: { project: Project }) {
  const modules = project.modules ?? [];
  if (modules.length === 0) {
    const initials = project.title.split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
    return (
      <span aria-hidden className="absolute inset-0 flex items-center justify-center font-mono text-6xl text-accent/70">
        {initials}
      </span>
    );
  }
  return (
    <div aria-hidden className="absolute inset-0 flex flex-col justify-center gap-1.5 p-6 md:p-8 font-mono text-xs md:text-sm text-slate-400">
      <p className="mb-2 text-accent">{modules.length} modules</p>
      {modules.slice(0, 5).map((m) => (
        <p key={m.id} className="truncate">{m.title}</p>
      ))}
      {modules.length > 5 && <p className="text-slate-600">+ {modules.length - 5} more</p>}
    </div>
  );
}

/*
  A project's cover. Hovering plays through its other images, loaded only once
  the pointer arrives. Images that fail to load drop out of the rotation, and
  with none left the cover falls back to listing the project's modules.
*/
export default function ProjectCover({ project, sizes, className, showCount = true }: { project: Project; sizes: string; className?: string; showCount?: boolean }) {
  const [failed, setFailed] = useState<string[]>([]);
  const [armed, setArmed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);

  const shots = shotsOf(project).filter((src) => !failed.includes(src));
  const count = shots.length;
  const current = count > 0 ? index % count : 0;

  useEffect(() => {
    if (!playing || count < 2) return;
    const timer = setInterval(() => setIndex((i) => i + 1), CYCLE_MS);
    return () => clearInterval(timer);
  }, [playing, count]);

  const onEnter = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setArmed(true);
    setPlaying(true);
    setIndex(1);
  };
  const onLeave = () => {
    setPlaying(false);
    setIndex(0);
  };

  return (
    <div
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      className={cn("relative overflow-hidden border border-rule bg-surface transition-colors duration-300 group-hover:border-accent/60", className)}
    >
      {count === 0 && <CoverFallback project={project} />}

      {shots.slice(0, armed ? count : 1).map((src, i) => (
        // The first image stays put underneath so a slow load never shows a gap
        <span
          key={src}
          className={cn(
            "absolute inset-0 transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
            i === 0 || i === current ? "opacity-100" : "opacity-0"
          )}
        >
          <Image
            src={src}
            alt=""
            fill
            sizes={sizes}
            onError={() => setFailed((list) => [...list, src])}
            className="shot-img object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
          />
        </span>
      ))}

      {count > 1 && (
        <>
          {showCount && (
            <span className={cn(
              "absolute right-3 top-3 px-2 py-0.5 bg-black/75 font-mono text-[11px] text-[#f5f0e4] transition-opacity duration-300",
              playing && "opacity-0"
            )}>
              {count} images
            </span>
          )}
          <span aria-hidden className={cn(
            "absolute left-3 right-3 bottom-3 flex gap-1 transition-opacity duration-300",
            playing ? "opacity-100" : "opacity-0"
          )}>
            {shots.map((src, i) => (
              <span key={src} className={cn("h-0.5 flex-1 transition-colors duration-300", i === current ? "bg-accent" : "bg-white/30")} />
            ))}
          </span>
        </>
      )}
    </div>
  );
}
