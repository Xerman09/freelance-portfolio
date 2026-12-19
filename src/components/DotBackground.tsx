"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const GAP = 22; // Grid spacing
const BASE_ALPHA = 0.1; // Resting dot strength
const LIGHT_RADIUS = 230; // Reach of the cursor's light
const PUSH = 9; // How far the cursor moves nearby dots
const RIPPLE_SPEED = 620; // px per second
const RIPPLE_WIDTH = 80;
const RIPPLE_LIFE = 1.3; // Seconds
const MAX_RIPPLES = 4;
const TEXT_CALM = 0.3; // Dot strength behind text, so copy stays readable
const TEXT_PADDING = 10;
const TEXT = "h1, h2, h3, h4, p, dl, a, figcaption, li:not(:has(p, h3, h4))";

type Ripple = { x: number; y: number; born: number };

/*
  Dot grid behind the whole page. The canvas stays pinned to the screen and the
  grid scrolls with the content. Dots near the cursor light up gold and lean away
  from it, a click sends a ripple through the grid, and with no cursor around a
  dim light drifts on its own. The canvas ignores pointer events, so the listeners
  sit on the window and the content above stays clickable. Under reduced motion it
  draws the resting grid only.
*/
export default function DotBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();
  const remeasureRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    remeasureRef.current?.();
  }, [pathname]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let cols = 0;
    let textCells = new Uint8Array(0); // One flag per grid cell of the page: is there text over it
    let foreground = "";
    let accent = "";

    let frame = 0;
    const started = performance.now();

    const pointer = { x: 0, y: 0, active: false }; // Viewport coordinates
    const light = { x: 0, y: 0, strength: 0 }; // Viewport coordinates, eased toward the target
    const ripples: Ripple[] = []; // Page coordinates, so they scroll with the grid

    const readColors = () => {
      const style = getComputedStyle(document.documentElement);
      foreground = style.getPropertyValue("--foreground").trim();
      accent = style.getPropertyValue("--accent").trim();
    };

    const measureText = () => {
      cols = Math.ceil(width / GAP) + 1;
      const rows = Math.ceil(document.documentElement.scrollHeight / GAP) + 1;
      textCells = new Uint8Array(cols * rows);

      for (const el of document.querySelectorAll(`main :is(${TEXT}), footer :is(${TEXT})`)) {
        const box = el.getBoundingClientRect();
        if (!box.width || !box.height) continue;
        const top = box.top + window.scrollY;
        const firstCol = Math.max(0, Math.ceil((box.left - TEXT_PADDING - GAP / 2) / GAP));
        const lastCol = Math.min(cols - 1, Math.floor((box.right + TEXT_PADDING - GAP / 2) / GAP));
        const firstRow = Math.max(0, Math.ceil((top - TEXT_PADDING - GAP / 2) / GAP));
        const lastRow = Math.min(rows - 1, Math.floor((top + box.height + TEXT_PADDING - GAP / 2) / GAP));
        for (let row = firstRow; row <= lastRow; row++) {
          textCells.fill(1, row * cols + firstCol, row * cols + lastCol + 1);
        }
      }
    };

    const layout = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      measureText();
    };

    const draw = (now: number) => {
      const fade = still ? 1 : Math.min(1, (now - started) / 900);
      const scroll = window.scrollY;
      ctx.clearRect(0, 0, width, height);

      for (let i = ripples.length - 1; i >= 0; i--) {
        if ((now - ripples[i].born) / 1000 > RIPPLE_LIFE) ripples.splice(i, 1);
      }

      // Follow the cursor, or drift slowly when there isn't one on the page
      const targetX = pointer.active ? pointer.x : width * (0.5 + 0.38 * Math.sin(now / 5200));
      const targetY = pointer.active ? pointer.y : height * (0.5 + 0.34 * Math.sin(now / 3700));
      const targetStrength = pointer.active ? 1 : 0.4;
      if (light.strength === 0) {
        light.x = targetX;
        light.y = targetY;
      }
      light.x += (targetX - light.x) * 0.14;
      light.y += (targetY - light.y) * 0.14;
      light.strength += (targetStrength - light.strength) * 0.06;

      const lit: { x: number; y: number; amount: number }[] = [];

      ctx.fillStyle = foreground;
      // Only the rows on screen are drawn, however long the page is
      for (let row = Math.max(0, Math.floor(scroll / GAP) - 1); ; row++) {
        const pageY = GAP / 2 + row * GAP;
        const dotY = pageY - scroll;
        if (dotY >= height) break;

        for (let col = 0; col < cols; col++) {
          const dotX = GAP / 2 + col * GAP;
          if (dotX >= width) break;
          const calm = textCells[row * cols + col] ? TEXT_CALM : 1;
          let amount = 0;
          let px = 0;
          let py = 0;

          if (!still) {
            const dx = dotX - light.x;
            const dy = dotY - light.y;
            const dist = Math.hypot(dx, dy);
            if (dist < LIGHT_RADIUS) {
              const t = 1 - dist / LIGHT_RADIUS;
              const force = t * t * (3 - 2 * t) * light.strength;
              amount = force;
              if (dist > 0) {
                px += (dx / dist) * force * PUSH;
                py += (dy / dist) * force * PUSH;
              }
            }

            for (const ripple of ripples) {
              const age = (now - ripple.born) / 1000;
              const rx = dotX - ripple.x;
              const ry = pageY - ripple.y;
              const dist = Math.hypot(rx, ry);
              const band = 1 - Math.abs(dist - age * RIPPLE_SPEED) / RIPPLE_WIDTH;
              if (band > 0 && dist > 0) {
                const force = band * (1 - age / RIPPLE_LIFE);
                amount = Math.max(amount, force);
                px += (rx / dist) * force * PUSH * 1.4;
                py += (ry / dist) * force * PUSH * 1.4;
              }
            }
          }

          amount *= calm;
          const x = dotX + px;
          const y = dotY + py;

          ctx.globalAlpha = BASE_ALPHA * calm * (1 - amount) * fade;
          ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
          if (amount > 0.02) lit.push({ x, y, amount });
        }
      }

      ctx.fillStyle = accent;
      for (const { x, y, amount } of lit) {
        const size = 1.5 + amount * 2.5;
        ctx.globalAlpha = amount * 0.85 * fade;
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      draw(now);
      frame = requestAnimationFrame(loop);
    };
    const redrawIfStill = () => {
      if (!still || frame) return;
      frame = requestAnimationFrame((now) => {
        frame = 0;
        draw(now);
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };
    // A click rather than a press, so scrolling a phone doesn't set off ripples
    const onClick = (e: MouseEvent) => {
      ripples.push({ x: e.clientX, y: e.clientY + window.scrollY, born: performance.now() });
      if (ripples.length > MAX_RIPPLES) ripples.shift();
    };

    readColors();
    layout();
    redrawIfStill();

    // Text moves as the entrance and scroll reveals finish, and when the page changes height
    let measureTimer = 0;
    const measureSoon = () => {
      window.clearTimeout(measureTimer);
      measureTimer = window.setTimeout(() => {
        measureText();
        redrawIfStill();
      }, 200);
    };
    remeasureRef.current = measureSoon;
    const onTransitionEnd = (e: TransitionEvent) => {
      if ((e.target as Element).classList.contains("reveal")) measureSoon();
    };
    const settled = window.setTimeout(measureSoon, 1100);

    const resize = new ResizeObserver(() => {
      layout();
      redrawIfStill();
    });
    resize.observe(canvas);
    const pageResize = new ResizeObserver(measureSoon);
    pageResize.observe(document.body);

    // Theme changes swap the class on <html>
    const theme = new MutationObserver(() => {
      readColors();
      redrawIfStill();
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    document.addEventListener("transitionend", onTransitionEnd);
    if (still) {
      window.addEventListener("scroll", redrawIfStill, { passive: true });
    } else {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("click", onClick, { passive: true });
      document.documentElement.addEventListener("pointerleave", onPointerLeave);
      frame = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settled);
      window.clearTimeout(measureTimer);
      resize.disconnect();
      pageResize.disconnect();
      theme.disconnect();
      document.removeEventListener("transitionend", onTransitionEnd);
      window.removeEventListener("scroll", redrawIfStill);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("click", onClick);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  // Large viewport height, so a phone's collapsing address bar doesn't resize the canvas mid scroll
  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="no-print fixed left-0 top-0 w-full h-lvh -z-10 pointer-events-none"
    />
  );
}
