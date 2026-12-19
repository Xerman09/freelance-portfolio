"use client";

import { useState } from "react";
import Link from "next/link";
import ProjectCover from "@/components/ProjectCover";
import CertificatePreview from "@/components/CertificatePreview";
import { managedOrgs, managedSites } from "@/data/managedSites";
import { stagger } from "@/lib/utils";
import { portfolioData } from "@/data/portfolio";
import { formatDay } from "@/lib/dates";
import type { Project, TechStack, Certificate, Seminar, Skill } from "@/data/types";

type ProjectWithTech = Project & { techStack: TechStack[] };

// Runs the photo's light sweep again, skipping the delay it waits on page load
function replaySweep(e: React.MouseEvent<HTMLElement>) {
  const sweep = e.currentTarget
    .getAnimations({ subtree: true })
    .find((a) => a instanceof CSSAnimation && a.animationName === "sweep");
  if (!sweep || sweep.playState === "running") return;
  sweep.currentTime = sweep.effect?.getTiming().delay ?? 0;
  sweep.play();
}

// A CV-style section: path label (sticky on desktop) on the left, content on the right.
function Section({ id, label, note, children }: { id: string; label: string; note?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="relative border-t border-rule py-14 md:py-20 scroll-mt-14">
      <span aria-hidden className="draw-rule" />
      <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-6 md:gap-12">
        <div className="reveal md:sticky md:top-24 self-start">
          <h2 className="font-mono text-base text-slate-300">
            <a href={`#${id}`} className="hover:text-foreground">
              <span className="text-accent">/</span>{label}
            </a>
          </h2>
          {note && <p className="mt-1 text-sm text-slate-400">{note}</p>}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

// "for client · 10 modules · live"
function ProjectMeta({ project }: { project: Project }) {
  const meta = [
    project.client?.name && `for ${project.client.name.toLowerCase()}`,
    project.modules?.length > 0 && `${project.modules.length} modules`,
  ].filter(Boolean);
  if (meta.length === 0 && !project.link) return null;
  return (
    <p className="mt-1.5 font-mono text-xs text-slate-500">
      {meta.join(" · ")}
      {project.link && <>{meta.length > 0 && " · "}<span className="text-accent">live</span></>}
    </p>
  );
}

// Small square-cornered token for stack lists
function Token({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block px-2 py-0.5 border border-rule font-mono text-xs text-slate-300">{children}</span>
  );
}

// Feeds the pointer position to the .spot glow
function trackPointer(e: React.PointerEvent<HTMLElement>) {
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--x", `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty("--y", `${e.clientY - box.top}px`);
}

export default function HomeClient({
  featuredProjects,
  certificates,
  seminars = [],
  dbSkills = []
}: {
  featuredProjects: ProjectWithTech[],
  certificates: Certificate[],
  seminars?: Seminar[],
  dbSkills?: Skill[]
}) {
  const { bio } = portfolioData;
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // Showcase the first featured project that has a screenshot
  const featured = featuredProjects.find((p) => p.image) ?? featuredProjects[0];
  const others = featuredProjects.filter((p) => p !== featured);

  const skillGroups = [
    { label: "frontend", key: "FRONTEND", fallback: portfolioData.skills.frontend },
    { label: "backend", key: "BACKEND", fallback: portfolioData.skills.backend },
    { label: "database", key: "DATABASE", fallback: portfolioData.skills.database },
    { label: "devops", key: "DEVOPS", fallback: portfolioData.skills.devops },
    { label: "mobile", key: "MOBILE", fallback: portfolioData.skills.mobile },
    { label: "embedded & iot", key: "EMBEDDED", fallback: portfolioData.skills.embedded },
    { label: "hosting", key: "SERVER", fallback: portfolioData.skills.server },
    { label: "domains", key: "SYSTEMS", fallback: portfolioData.skills.systems },
  ].map((g) => {
    const fromDb = dbSkills.filter((s) => s.category === g.key).map((s) => s.name);
    return { label: g.label, items: fromDb.length > 0 ? fromDb : g.fallback };
  });
  const toolCount = skillGroups.reduce((n, g) => n + g.items.length, 0);

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 pt-28 md:pt-36">

      {/* Intro */}
      <header className="relative pb-16 md:pb-24">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_340px] lg:grid-cols-[1fr_380px] gap-12 md:gap-16 items-center">
          <div className="order-2 md:order-1">
            <p className="rise font-mono text-xs text-slate-500 mb-6" style={{ animationDelay: "0ms" }}>
              Computer Engineer · {bio.title} · Rosales, Pangasinan, PH
            </p>
            <h1 className="font-sans font-semibold text-5xl sm:text-6xl md:text-7xl leading-[1.02] tracking-[-0.035em] text-foreground">
              {["Erman", "Ace", "Cerujano"].map((word, i) => (
                <span key={word}>
                  <span className="word"><span className="word-in" style={{ animationDelay: `${60 + i * 110}ms` }}>{word}</span></span>{" "}
                </span>
              ))}
            </h1>
            <p className="rise mt-4 text-xl md:text-2xl font-medium text-slate-300" style={{ animationDelay: "120ms" }}>
              Full-stack Developer & Systems Administrator
            </p>
            <p className="rise mt-6 text-base md:text-lg text-slate-400 leading-relaxed max-w-xl" style={{ animationDelay: "180ms" }}>
              I build ERP, CRM and healthcare platforms end to end — from the database and API to the
              interface — and run the Linux infrastructure they&apos;re deployed on.
            </p>

            <div className="rise mt-9 flex flex-wrap items-center gap-3" style={{ animationDelay: "240ms" }}>
              <Link
                href="/contact"
                className="sheen group/cta inline-flex items-center gap-2 px-5 py-3 bg-accent text-background text-sm font-semibold hover:-translate-y-0.5 active:translate-y-0 transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                Get in touch <span aria-hidden className="transition-transform group-hover/cta:translate-x-1">→</span>
              </Link>
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 px-5 py-3 border border-rule-strong text-sm font-semibold text-foreground hover:border-foreground transition-colors"
              >
                View my work
              </Link>
              <Link
                href="/resume"
                className="group/cv inline-flex items-center gap-2 px-3 py-3 text-sm font-semibold text-slate-300 hover:text-foreground transition-colors"
              >
                <span className="underline decoration-rule-strong underline-offset-4 group-hover/cv:decoration-accent">Résumé</span>
                <span aria-hidden className="px-1 py-px border border-rule-strong font-mono text-[10px] text-slate-500">PDF</span>
              </Link>
            </div>

            <p className="rise mt-6 flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs text-slate-500" style={{ animationDelay: "300ms" }}>
              <span className="text-slate-600">elsewhere</span>
              <a href={bio.socials.github} target="_blank" rel="noopener noreferrer" className="hover:text-accent">GitHub ↗</a>
              <a href={bio.socials.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-accent">LinkedIn ↗</a>
              <a href={`mailto:${bio.email}`} className="hover:text-accent">{bio.email}</a>
            </p>
          </div>

          <figure onMouseEnter={replaySweep} className="rise group order-1 md:order-2 relative w-full max-w-[260px] md:max-w-none mr-4 md:mr-0" style={{ animationDelay: "120ms" }}>
            {/* Offset accent panel behind the photo */}
            <div
              aria-hidden
              className="absolute inset-0 translate-x-3 translate-y-3 md:translate-x-4 md:translate-y-4 border border-accent/40 bg-gradient-to-br from-accent/20 via-accent/5 to-transparent transition-transform duration-500 group-hover:translate-x-2 group-hover:translate-y-2"
            />

            <div className="portrait relative overflow-hidden bg-[var(--portrait-bg)]">
              <img
                src="/profile.png"
                alt="Portrait of Erman Ace Cerujano"
                className="portrait-img block w-full aspect-[4/5] object-cover transition-transform duration-700 group-hover:scale-[1.02]"
              />
              <div aria-hidden className="portrait-rim absolute inset-0" />
              <div aria-hidden className="portrait-fade absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
            </div>

            {/* Viewfinder corners */}
            <span aria-hidden className="corner -top-2 -left-2 border-t-2 border-l-2" />
            <span aria-hidden className="corner -top-2 -right-2 border-t-2 border-r-2" />
            <span aria-hidden className="corner -bottom-2 -left-2 border-b-2 border-l-2" />
            <span aria-hidden className="corner -bottom-2 -right-2 border-b-2 border-r-2" />
          </figure>
        </div>
      </header>

      <Section id="about" label="about">
        <h3 className="reveal max-w-3xl text-3xl md:text-4xl lg:text-5xl font-semibold leading-[1.1] tracking-tight text-balance text-foreground">
          I build the software a business runs on, <span className="text-accent">and the servers it runs on.</span>
        </h3>

        <div className="mt-10 md:mt-12 grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-10 lg:gap-14">
          <div className="reveal space-y-5 text-base md:text-lg leading-relaxed text-slate-300 text-justify">
            <p>
              I&apos;m Erman, a computer engineer from Rosales, Pangasinan. I work across the full stack — designing
              databases, building backend APIs and frontend interfaces, and running the Linux servers and Docker
              infrastructure that keep production systems reliable.
            </p>
            <p>
              Most of what I build is business and healthcare software, like the{" "}
              <Link href="/projects/dm3-app" className="ink-link text-foreground">DM3 medical equipment platform</Link> and the{" "}
              <Link href="/projects/home-health-system" className="ink-link text-foreground">Home Health Portal</Link>. Alongside
              my engineering work, I&apos;m taking a Master of Science in Management Engineering at PHINMA University of Pangasinan.
            </p>
          </div>

          <aside className="reveal" style={stagger(1)}>
            <h4 className="text-sm font-semibold text-foreground">At a glance</h4>
            <dl className="mt-3 border-t border-rule divide-y divide-rule text-sm">
              {[
                ["Based in", "Rosales, Pangasinan, PH"],
                ["Focus", "ERP, CRM and healthcare"],
                ["Stack", "React, Next.js, Node, PHP, MySQL, Docker"],
              ].map(([k, v]) => (
                <div key={k} className="py-3">
                  <dt className="text-slate-400">{k}</dt>
                  <dd className="mt-0.5 text-foreground">{v}</dd>
                </div>
              ))}
              <div className="py-3">
                <dt className="text-slate-400">Contact</dt>
                <dd className="mt-0.5 space-y-0.5">
                  <a href={`mailto:${bio.email}`} className="ink-link block w-fit break-all text-foreground">{bio.email}</a>
                  <a href={`tel:${bio.phone.replace(/\s/g, "")}`} className="ink-link block w-fit text-foreground">{bio.phone}</a>
                </dd>
              </div>
            </dl>
          </aside>
        </div>

        {/* What the work actually consists of, in three lines */}
        <ul className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { k: "Build", v: "Web apps end to end: ERP, HRIS, CRM and healthcare platforms in PHP, Node, React, Vue and Next.js." },
            { k: "Run", v: "Linux servers, Docker deployments, VPS and cPanel hosting, and database tuning." },
            { k: "Deliver", v: "End-to-end product execution, from system analysis and architecture to deployment and support." },
          ].map(({ k, v }, i) => (
            <li key={k} onPointerMove={trackPointer} className="spot reveal p-5 bg-surface border border-rule hover:border-accent/60 transition-colors duration-300" style={stagger(i)}>
              <p className="text-lg font-semibold text-accent">{k}</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{v}</p>
            </li>
          ))}
        </ul>
      </Section>

      {featured && (
        <Section id="work" label="work" note={`${featuredProjects.length} featured`}>
          {/* Lead project gets a full-width showcase */}
          <Link href={`/projects/${featured.id}`} className="reveal group block">
            <ProjectCover project={featured} sizes="(min-width: 1024px) 860px, 100vw" className="aspect-[16/9]" />
            <div className="mt-6 grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-4 lg:gap-10">
              <div>
                <h3 className="text-2xl md:text-3xl font-semibold leading-tight tracking-tight group-hover:text-accent transition-colors duration-300">
                  {featured.title} <span aria-hidden className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span>
                </h3>
                <ProjectMeta project={featured} />
                <p className="mt-3 text-slate-400 leading-relaxed max-w-2xl line-clamp-3">{featured.description}</p>
              </div>
              {featured.techStack?.length > 0 && (
                <div className="flex flex-wrap content-start gap-1.5 lg:pt-1">
                  {featured.techStack.map((t) => <Token key={t.id}>{t.name}</Token>)}
                </div>
              )}
            </div>
          </Link>

          {others.length > 0 && (
            <ul className="mt-12 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-12">
              {others.map((project, i) => (
                <li key={project.id} className="reveal" style={stagger(i)}>
                  <Link href={`/projects/${project.id}`} className="group flex h-full flex-col">
                    <ProjectCover project={project} sizes="(min-width: 640px) 430px, 100vw" className="aspect-[16/10]" />
                    <h3 className="mt-5 text-lg md:text-xl font-semibold leading-snug tracking-tight group-hover:text-accent transition-colors duration-300">
                      {project.title} <span aria-hidden className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span>
                    </h3>
                    <ProjectMeta project={project} />
                    <p className="mt-3 text-sm text-slate-400 leading-relaxed line-clamp-3">{project.description}</p>
                    {project.techStack?.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {project.techStack.map((t) => <Token key={t.id}>{t.name}</Token>)}
                      </div>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/projects" className="ink-link inline-block mt-6 font-mono text-sm">all projects →</Link>
        </Section>
      )}

      <Section id="servers" label="servers" note={`${managedSites.length} sites · ${managedOrgs.length} organizations`}>
        <p className="reveal max-w-2xl text-base md:text-lg leading-relaxed text-slate-300 text-pretty">
          The live websites and sign-in systems I manage on the server side.
        </p>

        <ul className="reveal mt-8 border-t border-rule">
          {managedOrgs.map((org) => (
            <li key={org.slug} className="border-b border-rule">
              <Link href={`/projects#${org.slug}`} className="group grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-0.5 py-3 text-sm">
                <span className="font-semibold text-foreground transition-colors duration-300 group-hover:text-accent">{org.name}</span>
                <span className="font-mono text-xs text-slate-400 sm:pt-0.5">{org.sites.length} {org.sites.length === 1 ? "site" : "sites"} · {[...new Set(org.sites.map((site) => site.hosting))].join(", ")}</span>
              </Link>
            </li>
          ))}
        </ul>

        <Link href="/projects#servers" className="ink-link inline-block mt-6 font-mono text-sm">all server details →</Link>
      </Section>

      <Section id="education" label="education">
        <div className="reveal">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-1 sm:gap-6">
            <h3 className="text-xl md:text-2xl font-semibold leading-tight tracking-tight">Master of Science in Management Engineering</h3>
            <p className="flex items-center gap-2 text-sm font-medium text-accent shrink-0 sm:pt-1.5">
              <span aria-hidden className="pulse relative w-1.5 h-1.5 bg-accent" />
              In progress
            </p>
          </div>
          <p className="mt-2 text-base text-slate-300">PHINMA University of Pangasinan, Dagupan City Campus</p>
        </div>

        <div className="reveal mt-8 pt-6 border-t border-rule" style={stagger(1)}>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-1 sm:gap-6">
            <h3 className="text-xl md:text-2xl font-semibold leading-tight tracking-tight">BS Computer Engineering</h3>
            <p className="text-sm font-medium text-slate-300 shrink-0 sm:pt-1.5">2021 – 2025</p>
          </div>
          <p className="mt-2 text-base text-slate-300">Pangasinan State University, Urdaneta City Campus</p>
          <p className="mt-1 text-base text-slate-400">Major in System and Network Administration</p>
        </div>

        <div className="reveal mt-8 pt-6 border-t border-rule" style={stagger(2)}>
          <h3 className="text-lg font-semibold leading-snug">Civil Service Examination</h3>
          <p className="mt-1 text-base text-slate-300">Professional Level eligibility</p>
        </div>
      </Section>

      <Section id="tools" label="tools" note={`${toolCount} tools · ${skillGroups.length} areas`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-8">
          {skillGroups.map((g, i) => (
            <div key={g.label} className="reveal" style={stagger(i)}>
              <p className="font-mono text-xs text-slate-500 mb-3 pb-2 border-b border-rule">
                {g.label} <span className="text-slate-600">[{g.items.length}]</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {g.items.map((item, j) => (
                  <span key={item} className="pop" style={{ "--j": j } as React.CSSProperties}><Token>{item}</Token></span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      {certificates.length > 0 && (
        <Section id="certificates" label="certificates" note={`${certificates.length} credentials`}>
          <ul className="grid grid-cols-1 lg:grid-cols-3 gap-x-5 gap-y-10">
            {certificates.filter((cert) => cert.subCerts?.length).map((cert, i) => (
              <li key={cert.id} className="reveal group relative flex flex-col" style={stagger(i)}>
                <CertificatePreview certificate={cert} />
                <h3 className="mt-4 text-base font-semibold leading-snug transition-colors group-hover:text-accent">
                  <Link href={`/certificates/${cert.id}`} className="after:absolute after:inset-0">{cert.title}</Link>
                </h3>
                <p className="mt-1 text-sm text-slate-400">{[cert.issuer, formatDay(cert.date)].filter(Boolean).join(" · ")}</p>
                <div className="mt-auto pt-3 flex items-center justify-between gap-4 text-sm">
                  <span className="text-slate-400">{cert.subCerts?.length} courses</span>
                  {cert.link && (
                    <a href={cert.link} target="_blank" rel="noopener noreferrer" className="ink-link relative z-10">
                      Verify ↗
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <ul className="mt-10 border-t border-rule">
            {certificates.filter((cert) => !cert.subCerts?.length).map((cert, i) => (
              <li key={cert.id} className="reveal border-b border-rule" style={stagger(i)}>
                <Link href={`/certificates/${cert.id}`} className="group flex items-center justify-between gap-6 py-4">
                  <span>
                    <span className="font-semibold text-foreground transition-colors group-hover:text-accent">{cert.title}</span>
                    <span className="block text-sm text-slate-400 mt-0.5">{[cert.issuer, formatDay(cert.date)].filter(Boolean).join(" · ")}</span>
                  </span>
                  <span aria-hidden className="text-slate-400 transition-transform duration-300 group-hover:translate-x-1">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {seminars.length > 0 && (
        <Section id="seminars" label="seminars" note={`${seminars.length} attended`}>
          <ul className="divide-y divide-rule border-y border-rule">
            {seminars.map((seminar, i) => (
              <li key={seminar.id} style={stagger(i)} className="reveal grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-1 sm:gap-6 py-4">
                <div>
                  <p className="text-foreground">{seminar.title}</p>
                  <p className="text-sm text-slate-500 mt-0.5">{seminar.organization}</p>
                </div>
                <div className="font-mono text-xs text-slate-500 sm:text-right sm:pt-1">
                  {formatDay(seminar.date)}
                  {(seminar.image || seminar.link) && (
                    <span className="flex sm:justify-end gap-4 mt-1">
                      {seminar.image && (
                        <button onClick={() => setSelectedImage(seminar.image as string)} className="ink-link">photo</button>
                      )}
                      {seminar.link && (
                        <a href={seminar.link} target="_blank" rel="noopener noreferrer" className="ink-link">verify ↗</a>
                      )}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <Link href="/seminars" className="ink-link inline-block mt-6 font-mono text-sm">all seminars →</Link>
        </Section>
      )}

      {selectedImage && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedImage(null)}
          className="page-enter fixed inset-0 z-[70] flex items-center justify-center bg-background/95 p-5 md:p-10"
        >
          <button
            onClick={() => setSelectedImage(null)}
            className="absolute top-5 right-5 font-mono text-xs text-foreground"
          >
            [close]
          </button>
          <img
            src={selectedImage}
            alt="Seminar photo"
            onClick={(e) => e.stopPropagation()}
            className="rise max-w-full max-h-full object-contain border border-rule"
          />
        </div>
      )}
    </div>
  );
}
