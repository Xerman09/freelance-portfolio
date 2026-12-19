"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Mood = "curious" | "happy" | "surprised" | "cool" | "dizzy";

const QUIPS: { mood: Mood; text: string }[] = [
  { mood: "curious", text: "404 — I looked everywhere. Even behind this line." },
  { mood: "happy", text: "Boop! Still no page here, but thanks for visiting." },
  { mood: "surprised", text: "Whoa! Careful with that cursor." },
  { mood: "cool", text: "Route missing. Vibes intact." },
  { mood: "dizzy", text: "Too many pokes... try /projects or /seminars?" },
];

export default function NotFoundCharacter() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [isBlinking, setIsBlinking] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isBooped, setIsBooped] = useState(false);
  const [quipIndex, setQuipIndex] = useState(0);
  const [boopCount, setBoopCount] = useState(0);

  const current = QUIPS[quipIndex];

  // Track mouse position anywhere on the page for eye movement
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const angle = Math.atan2(dy, dx);
      const dist = Math.min(1, Math.hypot(dx, dy) / 260);
      setEyeOffset({
        x: Math.cos(angle) * 5.5 * dist,
        y: Math.sin(angle) * 4.5 * dist,
      });
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // Natural periodic blinking
  useEffect(() => {
    const interval = window.setInterval(() => {
      setIsBlinking(true);
      const t = window.setTimeout(() => setIsBlinking(false), 140);
      return () => window.clearTimeout(t);
    }, 3800);
    return () => window.clearInterval(interval);
  }, []);

  const handleBoop = () => {
    setBoopCount((c) => c + 1);
    setQuipIndex((i) => (i + 1) % QUIPS.length);
    setIsBooped(true);
    window.setTimeout(() => setIsBooped(false), 260);
  };

  const liftY = isBooped ? 6 : isHovered ? -10 : 0;

  return (
    <div className="mt-14 md:mt-20">
      {/* Sharp speech bubble + interaction hint */}
      <div className="flex flex-col items-center mb-3 min-h-[52px] justify-end">
        <div
          key={quipIndex}
          className="animate-in relative border border-rule-strong bg-surface px-4 py-2 font-mono text-xs text-foreground"
        >
          <span className="text-accent mr-2">&gt;_</span>
          {current.text}
          {boopCount > 0 && (
            <span className="ml-3 border-l border-rule-strong pl-2.5 text-slate-400">
              ×{boopCount}
            </span>
          )}
        </div>
      </div>

      {/* Peeking stage */}
      <div
        ref={containerRef}
        className="relative flex flex-col items-center pt-4"
      >
        <button
          type="button"
          onClick={handleBoop}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          aria-label="Interact with the 404 character"
          className="group relative z-10 cursor-pointer focus:outline-none select-none"
        >
          <svg
            width="180"
            height="122"
            viewBox="0 0 180 122"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{
              transform: `translateY(${liftY}px)`,
              transition: "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className="block overflow-visible"
          >
            {/* Left & Right Sharp Cat-Bot Ears */}
            <g
              style={{
                transformOrigin: "50px 42px",
                transform: isHovered ? "rotate(-4deg)" : "rotate(0deg)",
                transition: "transform 0.25s ease-out",
              }}
            >
              <polygon
                points="36,48 30,6 68,28"
                fill="var(--surface)"
                stroke="var(--rule-strong)"
                strokeWidth="2"
              />
              <polygon
                points="41,42 37,16 60,30"
                fill="var(--accent)"
                fillOpacity="0.22"
              />
            </g>

            <g
              style={{
                transformOrigin: "130px 42px",
                transform: isHovered ? "rotate(4deg)" : "rotate(0deg)",
                transition: "transform 0.25s ease-out",
              }}
            >
              <polygon
                points="144,48 150,6 112,28"
                fill="var(--surface)"
                stroke="var(--rule-strong)"
                strokeWidth="2"
              />
              <polygon
                points="139,42 143,16 120,30"
                fill="var(--accent)"
                fillOpacity="0.22"
              />
            </g>

            {/* Head Silhouette (sharp geometric octagon/chamfered frame) */}
            <polygon
              points="36,42 54,24 126,24 144,42 144,122 36,122"
              fill="var(--surface)"
              stroke="var(--rule-strong)"
              strokeWidth="2"
            />

            {/* Forehead gold accent bar */}
            <rect
              x="76"
              y="28"
              width="28"
              height="3"
              fill="var(--accent)"
            />

            {/* Visor / Face Plate */}
            <rect
              x="46"
              y="44"
              width="88"
              height="48"
              fill="var(--background)"
              stroke="var(--rule)"
              strokeWidth="1.5"
            />

            {/* Eyes based on mood */}
            {current.mood === "happy" ? (
              <g stroke="var(--accent)" strokeWidth="3" strokeLinecap="square">
                <polyline points="58,70 67,60 76,70" fill="none" />
                <polyline points="104,70 113,60 122,70" fill="none" />
              </g>
            ) : current.mood === "cool" ? (
              <g>
                {/* Sharp gold visor shades */}
                <polygon
                  points="52,58 84,58 80,74 54,74"
                  fill="var(--accent)"
                />
                <polygon
                  points="96,58 128,58 126,74 100,74"
                  fill="var(--accent)"
                />
                <line
                  x1="84"
                  y1="62"
                  x2="96"
                  y2="62"
                  stroke="var(--accent)"
                  strokeWidth="2.5"
                />
              </g>
            ) : current.mood === "dizzy" ? (
              <g stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="square">
                <line x1="60" y1="60" x2="74" y2="74" />
                <line x1="74" y1="60" x2="60" y2="74" />
                <line x1="106" y1="60" x2="120" y2="74" />
                <line x1="120" y1="60" x2="106" y2="74" />
              </g>
            ) : (
              <g>
                {/* Eye sockets */}
                <rect
                  x="56"
                  y="54"
                  width="24"
                  height={isBlinking ? 3 : 24}
                  transform={isBlinking ? "translate(0 11)" : undefined}
                  fill="var(--surface)"
                  stroke="var(--rule-strong)"
                  strokeWidth="1"
                />
                <rect
                  x="100"
                  y="54"
                  width="24"
                  height={isBlinking ? 3 : 24}
                  transform={isBlinking ? "translate(0 11)" : undefined}
                  fill="var(--surface)"
                  stroke="var(--rule-strong)"
                  strokeWidth="1"
                />

                {/* Tracking pupils */}
                {!isBlinking && (
                  <>
                    <rect
                      x={64 + eyeOffset.x}
                      y={62 + eyeOffset.y}
                      width={current.mood === "surprised" ? 6 : 8}
                      height={current.mood === "surprised" ? 6 : 8}
                      fill="var(--accent)"
                    />
                    <rect
                      x={108 + eyeOffset.x}
                      y={62 + eyeOffset.y}
                      width={current.mood === "surprised" ? 6 : 8}
                      height={current.mood === "surprised" ? 6 : 8}
                      fill="var(--accent)"
                    />
                    {/* Pixel highlight */}
                    <rect
                      x={65 + eyeOffset.x}
                      y={63 + eyeOffset.y}
                      width="2"
                      height="2"
                      fill="var(--foreground)"
                    />
                    <rect
                      x={109 + eyeOffset.x}
                      y={63 + eyeOffset.y}
                      width="2"
                      height="2"
                      fill="var(--foreground)"
                    />
                  </>
                )}
              </g>
            )}

            {/* Nose & Mouth */}
            <polygon points="87,79 93,79 90,83" fill="var(--accent)" />
            {current.mood === "surprised" ? (
              <rect
                x="86"
                y="86"
                width="8"
                height="5"
                fill="none"
                stroke="var(--foreground)"
                strokeWidth="1.5"
              />
            ) : (
              <path
                d="M82 86 L87 89 L90 86 L93 89 L98 86"
                stroke="var(--foreground)"
                strokeWidth="1.5"
                fill="none"
              />
            )}

            {/* Whiskers */}
            <g stroke="var(--rule-strong)" strokeWidth="1.5">
              <line x1="22" y1="68" x2="40" y2="70" />
              <line x1="20" y1="77" x2="40" y2="77" />
              <line x1="140" y1="70" x2="158" y2="68" />
              <line x1="140" y1="77" x2="160" y2="77" />
            </g>

            {/* Left & Right Paws gripping the edge */}
            <g>
              <rect
                x="44"
                y="108"
                width="22"
                height="14"
                fill="var(--surface)"
                stroke="var(--rule-strong)"
                strokeWidth="2"
              />
              <line x1="51" y1="112" x2="51" y2="122" stroke="var(--rule-strong)" strokeWidth="1.5" />
              <line x1="59" y1="112" x2="59" y2="122" stroke="var(--rule-strong)" strokeWidth="1.5" />

              <rect
                x="114"
                y="108"
                width="22"
                height="14"
                fill="var(--surface)"
                stroke="var(--rule-strong)"
                strokeWidth="2"
              />
              <line x1="121" y1="112" x2="121" y2="122" stroke="var(--rule-strong)" strokeWidth="1.5" />
              <line x1="129" y1="112" x2="129" y2="122" stroke="var(--rule-strong)" strokeWidth="1.5" />
            </g>
          </svg>
        </button>

        {/* Sharp multi-segment accent divider line (inspired by the screenshot's bottom bar) */}
        <div
          aria-hidden
          className={cn(
            "relative z-20 grid grid-cols-4 w-full h-[3px] -mt-[2px]",
            "border-b border-rule"
          )}
        >
          <span className="bg-accent" />
          <span className="bg-rule-strong" />
          <span className="bg-accent/60" />
          <span className="bg-rule-strong" />
        </div>

        <p className="mt-3 font-mono text-[11px] text-slate-500">
          Move your cursor or click the character to interact
        </p>
      </div>
    </div>
  );
}

