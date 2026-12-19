"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { categoryLabels, projects } from "@/data/projects"
import { managedOrgs, managedSites } from "@/data/managedSites"
import Link from "next/link"
import ExhibitRail from "@/components/ExhibitRail"
import ExhibitRoom, { type Enter } from "@/components/ExhibitRooms"
import ManagedServers from "@/components/ManagedServers"
import BetterGovSection from "@/components/BetterGovSection"
import { betterGovProjects } from "@/data/betterGov"
import { cn } from "@/lib/utils"

const ENTER_MS = 620 // Length of the zoom into a work before the page changes

type Entering = { src?: string; box: DOMRect }

// The visitor walks up to the work: its image grows past the screen edges as the page fades out
function EnterOverlay({ src, box }: Entering) {
  const scale = Math.max(window.innerWidth / box.width, window.innerHeight / box.height) * 1.05
  const style = {
    left: box.left,
    top: box.top,
    width: box.width,
    height: box.height,
    "--tx": `${window.innerWidth / 2 - (box.left + box.width / 2)}px`,
    "--ty": `${window.innerHeight / 2 - (box.top + box.height / 2)}px`,
    "--s": scale,
  } as React.CSSProperties

  return (
    <div aria-hidden className="fixed inset-0 z-50 pointer-events-none">
      {src && <img src={src} alt="" className="exhibit-zoom fixed object-cover object-top" style={style} />}
      <div className="exhibit-zoom-fade absolute inset-0 bg-background" />
    </div>
  )
}

export default function ProjectsPage() {
  const router = useRouter()
  const [filter, setFilter] = useState("ALL")
  const [entering, setEntering] = useState<Entering | null>(null)

  // Only offer filters for categories that actually have something to show
  const categories = [
    { id: "ALL", label: "All", count: projects.filter(p => p.id !== "better-rosales").length + managedSites.length + betterGovProjects.length },
    ...Object.entries(categoryLabels).map(([id, label]) => ({
      id,
      label,
      count: projects.filter(p => p.id !== "better-rosales" && p.category.toUpperCase() === id).length + (id === "SERVER" ? managedSites.length : 0),
    })).filter(cat => cat.count > 0),
    { id: "CIVIC", label: "Civic Tech", count: betterGovProjects.length },
  ]

  const filteredProjects = projects.filter(p => p.id !== "better-rosales" && (filter === "ALL" || p.category.toUpperCase() === filter))
  const showServers = filter === "ALL" || filter === "SERVER"
  const showBetterGov = filter === "ALL" || filter === "CIVIC"
  // The managed sites follow the rooms, as one stop or, on their own tab, one stop per organization
  const stops: { id: string; title: string }[] = [
    ...filteredProjects,
    ...(filter === "SERVER" ? managedOrgs.map(org => ({ id: org.slug, title: org.name })) : showServers ? [{ id: "servers", title: categoryLabels.SERVER }] : []),
    ...(showBetterGov ? betterGovProjects.map(p => ({ id: p.id, title: `${p.name} (BetterGov · Ongoing)` })) : []),
  ]
  const onView = [
    filteredProjects.length > 0 && `${filteredProjects.length} works`,
    showServers && `${managedSites.length} sites`,
    showBetterGov && `${betterGovProjects.length} civic projects`,
  ].filter(Boolean).join(" · ")

  const enter: Enter = project => e => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const cover = e.currentTarget.querySelector(".exhibit-cover") ?? e.currentTarget.closest("article")?.querySelector(".exhibit-cover")
    if (!cover) return
    e.preventDefault()
    setEntering({ src: cover.querySelector("img")?.currentSrc, box: cover.getBoundingClientRect() })
    window.setTimeout(() => router.push(`/projects/${project.id}`), ENTER_MS)
  }

  return (
    <div className="pb-12">
      {entering && <EnterOverlay {...entering} />}
      <ExhibitRail rooms={stops} />

      <div className="relative isolate overflow-clip pt-28 md:pt-36">
        <span aria-hidden className="exhibit-sweep absolute inset-y-0 left-0 w-full -z-10" />
        <header className="max-w-6xl mx-auto px-5 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5">
            <h1 aria-label="Work" className="font-display text-4xl md:text-6xl leading-[1.02]">
              <span aria-hidden className="word">
                {"Work".split("").map((letter, i) => (
                  <span key={i} className="word-in" style={{ animationDelay: `${100 + i * 70}ms` }}>{letter}</span>
                ))}
              </span>
            </h1>
            <p className="rise mt-6 text-lg text-slate-300 leading-relaxed text-pretty" style={{ animationDelay: "420ms" }}>
              Systems I&apos;ve designed, built or deployed — mostly business software for healthcare
              and schools, plus the infrastructure behind it.
            </p>
            {stops[0] && (
              <a href={`#${stops[0].id}`} className="rise group inline-flex items-center gap-3 mt-8 text-sm font-semibold text-foreground hover:text-accent transition-colors duration-300" style={{ animationDelay: "560ms" }}>
                Begin the tour <span aria-hidden className="exhibit-cue">↓</span>
              </a>
            )}
          </div>

          <nav aria-label="Works on view" className="lg:col-span-7 lg:pt-2">
            <p className="rise font-mono text-xs text-slate-400" style={{ animationDelay: "300ms" }}>On view · {onView}</p>
            <ol className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-8 border-t border-rule">
              {stops.map((stop, i) => (
                <li key={stop.id} className="rise border-b border-rule" style={{ animationDelay: `${360 + i * 45}ms` }}>
                  <a href={`#${stop.id}`} className="group flex gap-3 py-2 text-sm text-slate-300 hover:text-foreground transition-colors duration-300">
                    <span className="font-mono text-xs text-accent pt-0.5 w-5 shrink-0">{String(i + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 truncate transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1">{stop.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </header>
      </div>

      {categories.length > 2 && (
      <div className="max-w-6xl mx-auto px-5 md:px-8 mt-10">
      <div role="tablist" className="flex flex-wrap gap-x-6 gap-y-2 border-b border-rule pb-3">
        {categories.map(cat => (
          <button
            key={cat.id}
            role="tab"
            aria-selected={filter === cat.id}
            onClick={() => setFilter(cat.id)}
            className={cn(
              "text-sm transition-colors",
              filter === cat.id
                ? "text-foreground underline decoration-accent decoration-2 underline-offset-[10px]"
                : "text-slate-500 hover:text-foreground"
            )}
          >
            {cat.label} <span className="font-mono text-xs text-slate-500">{cat.count}</span>
          </button>
        ))}
      </div>
      </div>
      )}

      <div className="mt-12 md:mt-16">
        {filteredProjects.map((project, i) => (
          <ExhibitRoom key={project.id} project={project} index={i} total={filteredProjects.length} enter={enter} />
        ))}
      </div>

      {showServers && <ManagedServers title={categoryLabels.SERVER} />}

      {showBetterGov && <BetterGovSection />}

      <div className="relative border-t border-rule">
        <span aria-hidden className="draw-rule" style={{ top: 0 }} />
        <div className="reveal max-w-6xl mx-auto px-5 md:px-8 pt-14 md:pt-20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-lg text-slate-300">Have a system you need built or run?</p>
          <Link href="/contact" className="group/more text-sm font-semibold text-foreground hover:text-accent transition-colors duration-300">
            Get in touch <span aria-hidden className="inline-block transition-transform duration-300 group-hover/more:translate-x-1">→</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
