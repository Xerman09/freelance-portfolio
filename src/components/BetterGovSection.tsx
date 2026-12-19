"use client";

import Image from "next/image";
import Link from "next/link";
import {
  betterGovInfo,
  betterGovProjects,
  betterGovProvinceProjects,
  type BetterGovProject,
} from "@/data/betterGov";
import { cn } from "@/lib/utils";

function trackRoom(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - box.top}px`);
}

function CivicProjectRoom({
  project,
  index,
  total,
}: {
  project: BetterGovProject;
  index: number;
  total: number;
}) {
  const mirrored = index % 2 === 1;

  return (
    <article
      id={project.id}
      onPointerMove={trackRoom}
      className="exhibit-room relative isolate overflow-clip border-t border-rule scroll-mt-14 py-20 md:py-28"
    >
      <span aria-hidden className="draw-rule" style={{ top: 0 }} />
      <span aria-hidden className="exhibit-torch absolute inset-0 -z-10" />

      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="reveal grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Primary Plaque & Overview */}
          <div
            className={cn(
              "lg:col-span-5 min-w-0",
              mirrored && "lg:order-2"
            )}
          >
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-slate-400">
              <span>
                <span className="text-accent">BetterGov</span> ·{" "}
                {String(index + 1).padStart(2, "0")} of{" "}
                {String(total).padStart(2, "0")}
              </span>
              <span className="inline-flex items-center gap-2 border border-accent/70 bg-accent/10 px-2 py-0.5 text-[11px] uppercase tracking-wider text-accent">
                <span
                  className={cn(
                    "relative h-1.5 w-1.5 bg-accent",
                    project.status === "Active" && "pulse"
                  )}
                />
                {project.status}
              </span>
            </div>

            <span aria-hidden className="block mt-3 h-px w-10 bg-accent" />

            <h2 className="mt-4 font-display text-3xl md:text-4xl leading-tight text-foreground">
              {project.caseStudyHref ? (
                <Link
                  href={project.caseStudyHref}
                  className="hover:text-accent transition-colors duration-300"
                >
                  {project.name}
                </Link>
              ) : (
                project.name
              )}
            </h2>

            <p className="mt-2 font-mono text-xs text-slate-400">
              {project.municipality}, {project.province} · {project.role}
            </p>

            <p className="mt-5 text-slate-300 leading-relaxed text-pretty">
              {project.summary}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-6 text-sm font-semibold">
              {project.caseStudyHref && (
                <Link
                  href={project.caseStudyHref}
                  className="group/more text-foreground hover:text-accent transition-colors duration-300"
                >
                  View case study{" "}
                  <span
                    aria-hidden
                    className="inline-block transition-transform duration-300 group-hover/more:translate-x-1"
                  >
                    →
                  </span>
                </Link>
              )}
              {project.url && (
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs font-normal text-slate-300 hover:text-accent transition-colors duration-300"
                >
                  {project.url.replace(/^https?:\/\//, "")} ↗
                </a>
              )}
              {project.github && (
                <a
                  href={project.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs font-normal text-slate-300 hover:text-accent transition-colors duration-300"
                >
                  GitHub ↗
                </a>
              )}
              <a
                href={betterGovInfo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs font-normal text-slate-400 hover:text-accent transition-colors duration-300"
              >
                bettergov.ph ↗
              </a>
            </div>
          </div>

          {/* Vitrine Dossier Card (with screenshot preview if available) */}
          <div
            className={cn(
              "lg:col-span-7 min-w-0",
              mirrored && "lg:order-1"
            )}
          >
            <div className="vitrine exhibit-frame relative overflow-hidden border border-rule-strong bg-[var(--exhibit-mat)] p-6 md:p-8">
              <span aria-hidden className="vitrine-light" />
              <span aria-hidden className="vitrine-glass" />

              {project.image && (
                <Link
                  href={project.caseStudyHref ?? project.url ?? "#"}
                  className="group relative block aspect-[16/10] w-full overflow-hidden border border-rule-strong mb-6 bg-background"
                >
                  <Image
                    src={project.image}
                    alt={`${project.name} portal screenshot`}
                    fill
                    sizes="(min-width: 1024px) 680px, 100vw"
                    className="object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                </Link>
              )}

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-rule pb-5 font-mono text-xs">
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-slate-500">
                    Initiative
                  </dt>
                  <dd className="mt-1 text-foreground">
                    {betterGovInfo.organization}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-slate-500">
                    Municipality
                  </dt>
                  <dd className="mt-1 text-foreground">
                    {project.municipality}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-slate-500">
                    Province
                  </dt>
                  <dd className="mt-1 text-foreground">{project.province}</dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-slate-500">
                    Status
                  </dt>
                  <dd className="mt-1 text-accent">{project.status}</dd>
                </div>
              </dl>

              <p className="mt-5 font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Scope &amp; Contributions
              </p>
              <ul className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {project.highlights.map((item, idx) => (
                  <li
                    key={item}
                    className="border border-rule bg-background/60 p-3.5 font-mono text-xs text-slate-300"
                  >
                    <span className="block text-[10px] text-accent mb-1.5">
                      0{idx + 1}
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function BetterGovSection() {
  const allProjects: BetterGovProject[] = [
    ...betterGovProvinceProjects.map((p) => ({
      id: p.id,
      name: p.name,
      municipality: `Province-wide (${p.municipalityCount} LGUs)`,
      municipalityPsgc: p.provincePsgc,
      province: p.province,
      provincePsgc: p.provincePsgc,
      barangayCount: p.municipalityCount,
      role: p.role,
      status: p.status,
      url: p.url,
      github: p.github,
      summary: p.summary,
      highlights: p.highlights,
      contributions: p.contributions,
    })),
    ...betterGovProjects,
  ];

  return (
    <div id={betterGovInfo.id} className="scroll-mt-14">
      {allProjects.map((project, index) => (
        <CivicProjectRoom
          key={project.id}
          project={project}
          index={index}
          total={allProjects.length}
        />
      ))}
    </div>
  );
}
