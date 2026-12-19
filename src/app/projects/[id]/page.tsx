import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import PageHeader from "@/components/PageHeader"
import { stagger } from "@/lib/utils"
import ProjectGallery from "@/components/ProjectGallery"
import ModuleGallery from "@/components/ModuleGallery"
import HomeHealthFeatures from "@/components/HomeHealthFeatures"
import MobileModulesGrid from "@/components/MobileModulesGrid"
import PhoneShowcase from "@/components/PhoneShowcase"
import { RfidFeature, type RfidFeatureKind } from "@/components/RfidReader"
import ColdStorage, { type ColdFeatureKind } from "@/components/ColdStorage"
import SolarMonitor from "@/components/SolarMonitor"
import WifiCardDemo, { type WifiFeatureKind } from "@/components/WifiCardDemo"
import { categoryLabels, getProjectById, projects, screensOf } from "@/data/projects"
import { engineeringCases } from "@/data/engineeringCases"

const rfidFeatureKinds: Record<string, RfidFeatureKind> = {
  "rfid-card-access": "card",
  "rfid-web-control": "website",
  "rfid-mobile-control": "mobile",
  "rfid-emergency-open": "emergency",
}
const coldFeatureKinds: Record<string, ColdFeatureKind> = {
  "cold-temp-monitoring": "monitor",
  "cold-leak-alarm": "leak",
}
const wifiFeatureKinds: Record<string, WifiFeatureKind> = {
  "nfc-wifi-tap": "nfc",
  "nfc-calling-card": "calling-card",
  "nfc-wifi-qr": "qr",
}

export async function generateStaticParams() {
  return projects.map((p) => ({
    id: p.id,
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const project = getProjectById((await params).id)
  if (!project) return {}
  const image = project.image || project.images?.[0]?.url
  const desc = project.description.split(/(?<=\.)\s+/)[0]
  return {
    title: project.title,
    description: desc,
    keywords: project.tags ? project.tags.split(",").map((t) => t.trim()) : undefined,
    alternates: { canonical: `/projects/${project.id}` },
    openGraph: {
      title: `${project.title} — Erman Ace Cerujano`,
      description: desc,
      url: `/projects/${project.id}`,
      ...(image ? { images: [image] } : {}),
    },
  }
}

export default async function ProjectDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = getProjectById(id);

  if (!project) return notFound()

  // Home Health presents its modules as a pinned horizontal tour instead of the usual list
  const isHomeHealth = project.id === "home-health-system"
  // The IoT systems show each feature with its own working demo
  const hasFeatureDemos = ["rfid-access-control", "cold-storage-monitoring", "solar-monitoring", "nfc-wifi-card"].includes(project.id)
  const demoFor = (moduleId: string) =>
    project.id === "solar-monitoring"
      ? <SolarMonitor />
      : project.id === "cold-storage-monitoring"
        ? <ColdStorage kind={coldFeatureKinds[moduleId] ?? "both"} />
        : project.id === "nfc-wifi-card"
          ? <WifiCardDemo kind={wifiFeatureKinds[moduleId] ?? "both"} />
          : <RfidFeature kind={rfidFeatureKinds[moduleId] ?? "card"} />
  const cover = project.image || project.images?.[0]?.url
  // A mobile app's screenshots go in phones, in place of the wide cover and gallery
  const screens = project.category === "MOBILE" ? screensOf(project) : []
  const isApp = screens.length > 0
  const projectJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://ermanacecerujano.com" },
          { "@type": "ListItem", position: 2, name: "Work", item: "https://ermanacecerujano.com/projects" },
          { "@type": "ListItem", position: 3, name: project.title, item: `https://ermanacecerujano.com/projects/${project.id}` },
        ],
      },
      {
        "@type": project.category === "MOBILE" ? "SoftwareApplication" : "CreativeWork",
        name: project.title,
        description: project.description,
        url: `https://ermanacecerujano.com/projects/${project.id}`,
        author: { "@id": "https://ermanacecerujano.com/#person" },
        ...(cover ? { image: `https://ermanacecerujano.com${cover}` } : {}),
      },
    ],
  }

  return (
    <article>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectJsonLd) }}
      />
      <div className="max-w-6xl mx-auto px-5 md:px-8 pt-28 md:pt-36">
        <PageHeader
          back={{ href: "/projects", label: "Work" }}
          meta={[(categoryLabels[project.category] ?? project.category).toLowerCase(), project.client?.name && `for ${project.client.name}`].filter(Boolean).join(" · ")}
          title={project.title}
          intro={project.description}
        />

        {(project.link || project.github) && (
          <div className="-mt-6 mb-12 flex flex-wrap gap-x-6 gap-y-2">
            {project.link && (
              <a href={project.link} target="_blank" rel="noopener noreferrer" className="ink-link">Visit the site ↗</a>
            )}
            {project.github && (
              <a href={project.github} target="_blank" rel="noopener noreferrer" className="ink-link">Source code ↗</a>
            )}
          </div>
        )}

        {cover && !isApp && (
          <div className="relative aspect-[16/9] border border-rule bg-surface overflow-hidden">
            <Image src={cover} alt={`${project.title} screenshot`} fill priority sizes="(min-width: 1152px) 1152px, 100vw" className="object-cover object-top" />
          </div>
        )}

        {isApp && (
          <div className="room-phone relative isolate overflow-clip border border-rule px-5 py-10 md:px-10 md:py-14">
            <span aria-hidden className="phone-halo phone-halo-center" />
            <PhoneShowcase screens={screens} />
          </div>
        )}

        <dl className="mt-12 border-t border-rule divide-y divide-rule">
          {project.client && (
            <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-1 sm:gap-12 py-4">
              <dt className="text-sm text-slate-500">Client</dt>
              <dd className="flex items-center gap-4">
                {project.client.logo && (
                  <span className="relative w-10 h-10 shrink-0 border border-rule bg-white">
                    <Image src={project.client.logo} alt="" fill className="object-contain p-1" />
                  </span>
                )}
                <span>
                  <span className="text-foreground">{project.client.name}</span>
                  {(project.client.location || project.client.phone) && (
                    <span className="block text-sm text-slate-500">
                      {[project.client.location, project.client.phone].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </span>
              </dd>
            </div>
          )}
          {project.techStack.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-2 sm:gap-12 py-4 items-center">
              <dt className="text-sm text-slate-500">Built with</dt>
              <dd className="flex flex-wrap gap-2">
                {project.techStack.map((t) => (
                  <span key={t.id} className="border border-rule bg-surface/60 px-2.5 py-1 font-mono text-xs text-foreground">
                    {t.name}
                  </span>
                ))}
              </dd>
            </div>
          )}
          {project.modules.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-1 sm:gap-12 py-4">
              <dt className="text-sm text-slate-500">{hasFeatureDemos ? "Features" : "Modules"}</dt>
              <dd className="text-foreground">{project.modules.length}</dd>
            </div>
          )}
        </dl>
      </div>

      {isHomeHealth ? (
        <div className="mt-20">
          <HomeHealthFeatures modules={project.modules} />
        </div>
      ) : hasFeatureDemos ? (
        <section className="room-rfid max-w-6xl mx-auto px-5 md:px-8 mt-20">
          <div className="border-t border-rule pt-14 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 className="label-comment font-mono text-sm lowercase text-slate-500">Features · {project.modules.length}</h2>
            <p className="text-sm text-slate-500">Each one below is interactive. Try it.</p>
          </div>
          <ol>
            {project.modules.map((mod, i) => (
              <li key={mod.id} className="reveal border-b border-rule last:border-b-0 py-12 md:py-16">
                <div className="grid grid-cols-1 md:grid-cols-[1fr_1.1fr] gap-4 md:gap-14 items-start mb-8 md:mb-10">
                  <div>
                    <p className="font-mono text-xs text-slate-500 mb-3">{String(i + 1).padStart(2, "0")}</p>
                    <h3 className="font-display text-2xl md:text-3xl leading-tight">{mod.title}</h3>
                  </div>
                  <p className="md:pt-7 text-slate-400 leading-relaxed text-pretty">{mod.description}</p>
                </div>
                {demoFor(mod.id)}
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <div className="max-w-6xl mx-auto px-5 md:px-8">
          {project.modules.length > 0 && (
            <section className="mt-20 border-t border-rule pt-14">
              <h2 className="label-comment font-mono text-sm lowercase text-slate-500 mb-4">
                {isApp ? "Screens & Capabilities" : "What it does"}
              </h2>
              {isApp ? (
                <MobileModulesGrid modules={project.modules} />
              ) : (
                <ol>
                  {project.modules.map((mod, i) => (
                    <li key={mod.id} style={stagger(i)} className="reveal border-b border-rule last:border-b-0 py-10 grid grid-cols-1 md:grid-cols-[1fr_1.1fr] gap-8 md:gap-14 items-start">
                      <div>
                        <p className="font-mono text-xs text-slate-500 mb-3">{String(i + 1).padStart(2, "0")}</p>
                        <h3 className="font-display text-2xl md:text-3xl leading-tight">{mod.title}</h3>
                        <p className="mt-4 text-slate-400 leading-relaxed">{mod.description}</p>
                      </div>
                      <ModuleGallery module={mod} />
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}

          {(() => {
            const cases = engineeringCases[project.id];
            if (!cases) return null;
            return (
              <section className="mt-20 border-t border-rule pt-14">
                <h2 className="label-comment font-mono text-sm lowercase text-slate-500 mb-6">
                  Engineering Challenges &amp; Solutions
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {cases.map((item) => (
                    <article
                      key={item.num}
                      className="vitrine exhibit-frame relative overflow-hidden border border-rule-strong bg-[var(--exhibit-mat)] p-6"
                    >
                      <span aria-hidden className="vitrine-light" />
                      <span aria-hidden className="vitrine-glass" />
                      <p className="font-mono text-xs text-accent">{item.num}</p>
                      <h3 className="mt-2 font-display text-xl text-foreground">
                        {item.title}
                      </h3>
                      <p className="mt-3 text-xs font-mono text-slate-500">
                        Problem: {item.challenge}
                      </p>
                      <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                        {item.solution}
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            );
          })()}

          {project.images && project.images.length > 0 && !isApp && (
            <section className="mt-20 border-t border-rule pt-14">
              <ProjectGallery images={project.images} />
            </section>
          )}
        </div>
      )}

      <div className="max-w-6xl mx-auto px-5 md:px-8 mt-20">
        <p className="border-t border-rule pt-10 text-lg text-slate-400">
          Need something like this built?{" "}
          <Link href="/contact" className="ink-link text-foreground">Get in touch</Link>
          {" "}or <Link href="/projects" className="ink-link text-foreground">see other work</Link>.
        </p>
      </div>
    </article>
  )
}
