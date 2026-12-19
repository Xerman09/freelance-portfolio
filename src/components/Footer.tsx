"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { portfolioData } from "@/data/portfolio";

const pages = [
  { href: "/projects", label: "Work" },
  { href: "/iot", label: "IoT Demo" },
  { href: "/bettergov", label: "BetterGov" },
  { href: "/github", label: "GitHub" },
  { href: "/certificates", label: "Certificates" },
  { href: "/seminars", label: "Seminars" },
  { href: "/contact", label: "Contact" },
];

export default function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  const { bio } = portfolioData;

  return (
    <footer className="border-t border-rule mt-24">
      <div className="max-w-6xl mx-auto px-5 md:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-[1.6fr_1fr_1fr] gap-12">
          <div>
            <p className="font-display text-2xl md:text-3xl leading-tight max-w-md">
              Working on something that needs building or keeping alive?
            </p>
            <a
              href={`mailto:${bio.email}`}
              className="mt-5 inline-block font-mono text-base md:text-lg text-accent ink-link"
            >
              {bio.email}
            </a>
            <p className="mt-2 font-mono text-sm text-slate-500">{bio.phone}</p>
          </div>

          <div>
            <p className="font-mono text-xs text-slate-500 mb-4">Pages</p>
            <ul className="space-y-2.5 text-sm">
              {pages.map((p) => (
                <li key={p.href}>
                  <Link href={p.href} className="text-slate-300 hover:text-foreground">{p.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="font-mono text-xs text-slate-500 mb-4">Elsewhere</p>
            <ul className="space-y-2.5 text-sm">
              <li><a href={bio.socials.github} target="_blank" rel="noopener noreferrer" className="text-slate-300 hover:text-foreground">GitHub ↗</a></li>
              <li><a href={bio.socials.linkedin} target="_blank" rel="noopener noreferrer" className="text-slate-300 hover:text-foreground">LinkedIn ↗</a></li>
              <li><Link href="/resume" className="text-slate-300 hover:text-foreground">Print Résumé</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-16 pt-6 border-t border-rule flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {bio.name}</p>
          <p>Rosales, Pangasinan, Philippines</p>
        </div>
      </div>
    </footer>
  );
}
