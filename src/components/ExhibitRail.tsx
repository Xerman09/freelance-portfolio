"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// Wayfinding on wide screens: one tick per room, and the current room's tick stretches out.
export default function ExhibitRail({ rooms }: { rooms: { id: string; title: string }[] }) {
  const [current, setCurrent] = useState<string | null>(null);
  const [overStrip, setOverStrip] = useState(false);
  const ids = rooms.map((room) => room.id).join("|");

  useEffect(() => {
    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) seen.add(entry.target.id);
          else seen.delete(entry.target.id);
        }
        const id = [...seen][0] ?? null;
        setCurrent(id);
        // The film strip runs edge to edge, so the ticks step aside while it passes
        setOverStrip(Boolean(id && document.getElementById(id)?.classList.contains("film-pin")));
      },
      { rootMargin: "-49% 0px -49% 0px" }
    );
    for (const id of ids.split("|")) {
      const room = document.getElementById(id);
      if (room) io.observe(room);
    }
    return () => io.disconnect();
  }, [ids]);

  return (
    <nav
      aria-label="Rooms"
      className={cn(
        "no-print hidden min-[1400px]:block fixed right-8 top-1/2 -translate-y-1/2 z-30 transition-opacity duration-500",
        current && !overStrip ? "opacity-100" : "opacity-0 pointer-events-none"
      )}
    >
      <ol className="flex flex-col items-end">
        {rooms.map((room, i) => {
          const active = room.id === current;
          return (
            <li key={room.id}>
              <a
                href={`#${room.id}`}
                aria-label={room.title}
                aria-current={active ? "true" : undefined}
                className="group flex items-center justify-end gap-2 py-2 font-mono text-xs"
              >
                <span className={cn(
                  "transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  active ? "text-accent" : "text-slate-400 opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0"
                )}>
                  {i + 1}
                </span>
                <span className={cn(
                  "block h-px origin-right transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  active ? "w-8 bg-accent" : "w-3 bg-rule-strong group-hover:w-5 group-hover:bg-foreground"
                )} />
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
