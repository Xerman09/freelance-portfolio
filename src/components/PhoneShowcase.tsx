"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import type { AppScreen } from "@/data/projects";

const SWIPE_PX = 40;
const number = (n: number) => String(n).padStart(2, "0");

// Screenshots of a mobile app, each in its own phone: the selected one faces the visitor with its neighbours angled behind it
export default function PhoneShowcase({ screens }: { screens: AppScreen[] }) {
  const [active, setActive] = useState(0);
  const swipeFrom = useRef<number | null>(null);
  const swiped = useRef(false);
  const count = screens.length;
  const go = (n: number) => setActive((n + count) % count);
  const screen = screens[active];

  return (
    <div
      className="showcase"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(active + 1);
        if (e.key === "ArrowLeft") go(active - 1);
      }}
    >
      <div
        className="showcase-stage"
        onPointerDown={(e) => {
          swipeFrom.current = e.clientX;
          swiped.current = false;
        }}
        onPointerUp={(e) => {
          if (swipeFrom.current === null) return;
          const moved = e.clientX - swipeFrom.current;
          swipeFrom.current = null;
          if (Math.abs(moved) > SWIPE_PX) {
            swiped.current = true;
            go(active + (moved < 0 ? 1 : -1));
          }
        }}
        onClickCapture={(e) => {
          // Letting go of a swipe also counts as a click on the phone under the pointer
          if (swiped.current) e.stopPropagation();
        }}
      >
        {screens.map((item, i) => {
          // How far from the front this phone stands, going whichever way round is shorter
          const half = Math.floor(count / 2);
          const offset = ((i - active + count + half) % count) - half;
          const distance = Math.abs(offset);
          const hidden = distance > 1;

          return (
            <button
              key={item.src}
              type="button"
              aria-label={offset === 0 ? `${item.title ?? `Screen ${i + 1}`}, show next screen` : `Show ${item.title ?? `screen ${i + 1}`}`}
              aria-hidden={hidden || undefined}
              tabIndex={hidden || count === 1 ? -1 : 0}
              onClick={() => go(offset === 0 ? active + 1 : i)}
              className={cn("showcase-phone", offset === 0 && "is-front", hidden && "is-hidden")}
              style={{ "--o": offset, "--d": distance, "--i": distance } as React.CSSProperties}
            >
              <span className="phone">
                <span aria-hidden className="phone-button phone-button-power" />
                <span aria-hidden className="phone-button phone-button-volume" />
                <span className={cn("phone-screen", item.src.includes("usintellix-health") && "!bg-white")}>
                  <Image
                    src={item.src}
                    alt=""
                    fill
                    sizes="300px"
                    className={
                      item.src.includes("usintellix-health")
                        ? "object-contain p-2"
                        : "object-cover object-top"
                    }
                  />
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="showcase-caption">
        <div aria-live="polite" className="min-w-0">
          <p className="font-mono text-xs text-slate-400">
            <span className="text-accent">{number(active + 1)}</span> / {number(count)}
          </p>
          {screen.title && <h3 className="mt-2 text-xl font-semibold text-foreground text-balance">{screen.title}</h3>}
          {screen.description && <p className="mt-2 text-sm leading-relaxed text-slate-300 text-pretty">{screen.description}</p>}
        </div>

        {count > 1 && (
          <div className="showcase-controls">
            <ol className="showcase-ticks">
              {screens.map((item, i) => (
                <li key={item.src}>
                  <button type="button" aria-label={`Show ${item.title ?? `screen ${i + 1}`}`} aria-current={i === active || undefined} onClick={() => go(i)}>
                    <span />
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" aria-label="Previous screen" onClick={() => go(active - 1)} className="showcase-arrow">←</button>
            <button type="button" aria-label="Next screen" onClick={() => go(active + 1)} className="showcase-arrow">→</button>
          </div>
        )}
      </div>
    </div>
  );
}
