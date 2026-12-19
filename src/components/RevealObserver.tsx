"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/*
  Adds `is-visible` to `.reveal` and `.draw-rule` elements as they scroll into view.
  Elements are only hidden once `reveal-ready` is on <html>, so content
  stays visible if this never runs (no JS, print, reduced motion).
*/
export default function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.documentElement.classList.add("reveal-ready");

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    const observeAll = () =>
      document.querySelectorAll(".reveal:not(.is-visible), .draw-rule:not(.is-visible)").forEach((el) => io.observe(el));
    observeAll();

    // Pick up content that renders later (e.g. GitHub repos after fetch)
    const mo = new MutationObserver(observeAll);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  return null;
}
