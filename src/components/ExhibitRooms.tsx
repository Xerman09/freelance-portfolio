"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import ProjectCover, { shotsOf } from "@/components/ProjectCover"
import PhoneShowcase from "@/components/PhoneShowcase"
import RfidReader from "@/components/RfidReader"
import ColdStorage from "@/components/ColdStorage"
import SolarMonitor from "@/components/SolarMonitor"
import WifiCardDemo from "@/components/WifiCardDemo"
import { screensOf } from "@/data/projects"
import { cn } from "@/lib/utils"
import type { Project } from "@/data/types"

const MAX_STUDIES = 3
const MOTES = 6 // Specks of dust drifting in each pool of light

export type Enter = (project: Project) => (e: React.MouseEvent<HTMLAnchorElement>) => void
type RoomProps = { project: Project; index: number; total: number; enter: Enter }

const delay = (n: number) => ({ "--n": n } as React.CSSProperties)
const hostOf = (project: Project) => project.link?.replace(/^https?:\/\//, "").replace(/\/$/, "")

// A soft light follows the mouse around the room
function trackRoom(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return
  const box = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty("--mx", `${e.clientX - box.left}px`)
  e.currentTarget.style.setProperty("--my", `${e.clientY - box.top}px`)
}

// The frame leans toward the mouse, and a glare slides across its surface
function tiltFrame(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return
  const box = e.currentTarget.getBoundingClientRect()
  const x = (e.clientX - box.left) / box.width
  const y = (e.clientY - box.top) / box.height
  e.currentTarget.style.setProperty("--ry", `${(x - 0.5) * 7}deg`)
  e.currentTarget.style.setProperty("--rx", `${(0.5 - y) * 5}deg`)
  e.currentTarget.style.setProperty("--gx", `${x * 100}%`)
  e.currentTarget.style.setProperty("--gy", `${y * 100}%`)
}
function resetFrame(e: React.PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty("--ry", "0deg")
  e.currentTarget.style.setProperty("--rx", "0deg")
}

// The walls every room shares; the room's own class sets its colours
function Room({ project, turn, className, children }: { project: Project; turn: number; className: string; children: React.ReactNode }) {
  return (
    <article
      id={project.id}
      onPointerMove={trackRoom}
      style={{ "--turn": turn } as React.CSSProperties}
      className={cn("exhibit-room relative isolate overflow-clip border-t border-rule scroll-mt-14", className)}
    >
      <span aria-hidden className="draw-rule" style={{ top: 0 }} />
      <span aria-hidden className="exhibit-torch absolute inset-0 -z-10" />
      {children}
    </article>
  )
}

function Spot() {
  return (
    <span aria-hidden className="exhibit-spot absolute -inset-x-[12%] -top-20 md:-top-28 -bottom-[12%] -z-10">
      {Array.from({ length: MOTES }, (_, m) => <span key={m} className="exhibit-mote" />)}
    </span>
  )
}

function Title({ project, enter, className, first = 1 }: { project: Project; enter: Enter; className: string; first?: number }) {
  return (
    <h2 className={cn("font-semibold leading-tight tracking-tight text-balance", className)}>
      <Link href={`/projects/${project.id}`} onClick={enter(project)} className="hover:text-accent transition-colors duration-300">
        {project.title.split(/\s+/).map((word, w) => (
          <span key={w}>
            <span className="word"><span className="exhibit-word-in" style={delay(first + Math.min(w, 7))}>{word}</span></span>{" "}
          </span>
        ))}
      </Link>
    </h2>
  )
}

function Links({ project, enter, n, className }: { project: Project; enter: Enter; n: number; className?: string }) {
  const host = hostOf(project)
  return (
    <div className={cn("exhibit-line mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold", className)} style={delay(n)}>
      <Link href={`/projects/${project.id}`} onClick={enter(project)} className="group/more text-foreground hover:text-accent transition-colors duration-300">
        View project <span aria-hidden className="inline-block transition-transform duration-300 group-hover/more:translate-x-1">→</span>
      </Link>
      {host && (
        <a href={project.link ?? undefined} target="_blank" rel="noopener noreferrer" className="font-mono text-xs font-normal text-slate-300 hover:text-accent transition-colors duration-300">
          {host} ↗
        </a>
      )}
    </div>
  )
}

function factsOf(project: Project) {
  const modules = project.modules?.length ?? 0
  return [
    project.client?.name && ["Client", project.client.name],
    project.techStack.length > 0 && ["Medium", project.techStack.map(t => t.name).join(", ")],
    modules > 0 && ["Scale", `${modules} modules`],
  ].filter(Boolean) as string[][]
}

function Number({ index, total }: { index: number; total: number }) {
  return (
    <>
      <p className="exhibit-line font-mono text-xs text-slate-400" style={delay(0)}>
        <span className="text-accent">No. {index + 1}</span> of {total}
      </p>
      <span aria-hidden className="exhibit-tick block mt-3 h-px w-10 bg-accent" />
    </>
  )
}

// Smaller pieces beside the wall text. Images that fail to load come off the wall.
function Studies({ project, enter, itemClass }: { project: Project; enter: Enter; itemClass: string }) {
  const [failed, setFailed] = useState<string[]>([])
  const studies = shotsOf(project).slice(1, MAX_STUDIES + 1).filter(src => !failed.includes(src))
  if (studies.length === 0) return null

  return (
    <Link href={`/projects/${project.id}`} onClick={enter(project)} aria-label={`More of ${project.title}`} className="grid grid-cols-3 gap-3 md:gap-5">
      {studies.map((src, i) => (
        <span key={src} style={delay(i)} className={cn("group block", itemClass)}>
          <span className="relative block aspect-[4/3] overflow-hidden">
            <Image
              src={src}
              alt=""
              fill
              sizes="(min-width: 1024px) 200px, 33vw"
              onError={() => setFailed(list => [...list, src])}
              className="object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
            />
          </span>
        </span>
      ))}
    </Link>
  )
}

// The classic room: a matted frame under a gallery light, unveiled by two curtains
function GalleryRoom({ project, index, total, enter }: RoomProps) {
  const mirrored = index % 2 === 1
  const facts = factsOf(project)
  const afterTitle = 2 + Math.min(project.title.split(/\s+/).length, 8)

  return (
    <Room project={project} turn={mirrored ? -1 : 1} className="py-20 md:py-28">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 lg:items-end">
          <div className={cn("reveal relative lg:col-span-8", mirrored && "lg:order-2")}>
            <Spot />
            <div className="exhibit-approach">
              <Link
                href={`/projects/${project.id}`}
                onClick={enter(project)}
                onPointerMove={tiltFrame}
                onPointerLeave={resetFrame}
                aria-label={project.title}
                className="exhibit-art exhibit-frame group relative block p-2.5 md:p-5 border border-rule-strong bg-[var(--exhibit-mat)] hover:border-accent/60"
              >
                <span className="exhibit-cover relative block">
                  <ProjectCover project={project} sizes="(min-width: 1024px) 720px, 100vw" className="aspect-[16/10]" showCount={false} />
                  <span aria-hidden className="exhibit-curtain exhibit-curtain-left" />
                  <span aria-hidden className="exhibit-curtain exhibit-curtain-right" />
                </span>
                <span aria-hidden className="exhibit-glare absolute inset-0" />
              </Link>
            </div>
          </div>

          <div className="reveal exhibit-float lg:col-span-4 min-w-0">
            <Number index={index} total={total} />
            <Title project={project} enter={enter} className="mt-3 text-2xl md:text-3xl" />
            {facts.length > 0 && (
              <dl className="mt-5 space-y-3 text-sm">
                {facts.map(([k, v], f) => (
                  <div key={k} className="exhibit-line" style={delay(afterTitle + f)}>
                    <dt className="font-mono text-xs text-slate-400">{k}</dt>
                    <dd className="mt-0.5 text-slate-200">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            <Links project={project} enter={enter} n={afterTitle + facts.length} />
          </div>
        </div>

        <div className="reveal mt-10 md:mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <p className={cn("exhibit-line lg:col-span-5 text-slate-300 leading-relaxed text-pretty", mirrored && "lg:order-2")} style={delay(0)}>{project.description}</p>
          <div className={cn("lg:col-span-7", mirrored && "lg:order-1")}>
            <Studies project={project} enter={enter} itemClass="exhibit-hang exhibit-frame p-1.5 md:p-2 border border-rule-strong bg-[var(--exhibit-mat)] hover:border-accent/60" />
          </div>
        </div>
      </div>
    </Room>
  )
}

// A circuit lab for a computer engineering department: a blue grid, and the piece is scanned in line by line
function CircuitRoom({ project, index, total, enter }: RoomProps) {
  const afterTitle = 2 + Math.min(project.title.split(/\s+/).length, 8)
  const modules = project.modules?.length ?? 0

  return (
    <Room project={project} turn={1} className="room-circuit py-20 md:py-28">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 lg:items-end">
          <div className="reveal relative lg:col-span-8">
            <Spot />
            <div className="exhibit-approach">
              <Link
                href={`/projects/${project.id}`}
                onClick={enter(project)}
                onPointerMove={tiltFrame}
                onPointerLeave={resetFrame}
                aria-label={project.title}
                className="exhibit-art circuit-frame group relative block"
              >
                <span aria-hidden className="circuit-corner circuit-corner-tl" />
                <span aria-hidden className="circuit-corner circuit-corner-tr" />
                <span aria-hidden className="circuit-corner circuit-corner-bl" />
                <span aria-hidden className="circuit-corner circuit-corner-br" />
                <span className="exhibit-cover circuit-reveal relative block">
                  <ProjectCover project={project} sizes="(min-width: 1024px) 720px, 100vw" className="aspect-[16/10]" showCount={false} />
                </span>
                <span aria-hidden className="circuit-scan" />
                <span aria-hidden className="exhibit-glare absolute inset-0" />
              </Link>
            </div>
          </div>

          <div className="reveal exhibit-float lg:col-span-4 min-w-0">
            <Number index={index} total={total} />
            <Title project={project} enter={enter} className="mt-3 text-2xl md:text-3xl font-mono" />
            {modules > 0 && (
              <p className="exhibit-line mt-5 font-mono text-xs text-slate-300" style={delay(afterTitle)}>
                <span className="text-accent">{modules}</span> modules
              </p>
            )}
            {project.techStack.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-1.5 font-mono text-xs text-slate-200">
                {project.techStack.map((tech, t) => (
                  <li key={tech.id} className="circuit-boot px-2 py-1 border border-rule-strong" style={delay(afterTitle + t)}>{tech.name}</li>
                ))}
              </ul>
            )}
            <Links project={project} enter={enter} n={afterTitle + 4} />
          </div>
        </div>

        <div className="reveal mt-10 md:mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <p className="exhibit-line lg:col-span-5 text-slate-300 leading-relaxed text-pretty" style={delay(0)}>{project.description}</p>
          <div className="lg:col-span-7">
            <Studies project={project} enter={enter} itemClass="circuit-boot p-1 border border-rule-strong hover:border-accent/60" />
          </div>
        </div>
      </div>
    </Room>
  )
}

// A landing page belongs in a browser: centred on a tinted wall, opening out from the middle of the window
function BrowserRoom({ project, index, total, enter }: RoomProps) {
  const facts = factsOf(project)
  const host = hostOf(project)
  const afterTitle = 2 + Math.min(project.title.split(/\s+/).length, 8)

  return (
    <Room project={project} turn={0} className="room-browser py-20 md:py-28">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="reveal max-w-3xl mx-auto text-center">
          <p className="exhibit-line font-mono text-xs text-slate-400" style={delay(0)}>
            <span className="text-accent">No. {index + 1}</span> of {total}
          </p>
          <Title project={project} enter={enter} className="mt-3 text-3xl md:text-5xl" />
          <p className="exhibit-line mt-5 text-slate-300 leading-relaxed text-pretty" style={delay(afterTitle)}>{project.description}</p>
        </div>

        <div className="reveal browser-stage relative mt-10 md:mt-14">
          <Spot />
          <div className="browser-approach max-w-5xl mx-auto">
            <div className="browser-window exhibit-frame rounded-none border border-rule-strong bg-[var(--exhibit-mat)] overflow-hidden">
              <div className="flex items-center gap-3 px-3 md:px-4 py-2.5 border-b border-rule">
                <span aria-hidden className="flex gap-1.5 shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-accent/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-accent/50" />
                  <span className="w-2.5 h-2.5 rounded-full bg-accent/25" />
                </span>
                <span className="min-w-0 flex-1 truncate rounded-none border border-rule px-3 py-1 text-center font-mono text-xs text-slate-300">{host ?? project.title}</span>
              </div>
              <Link href={`/projects/${project.id}`} onClick={enter(project)} aria-label={project.title} className="group block">
                <span className="exhibit-cover block">
                  <ProjectCover project={project} sizes="(min-width: 1024px) 1000px, 100vw" className="aspect-[16/9] border-0" showCount={false} />
                </span>
              </Link>
            </div>
          </div>
        </div>

        <div className="reveal mt-10 md:mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start max-w-5xl mx-auto">
          <div className="lg:col-span-5">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              {facts.map(([k, v], f) => (
                <div key={k} className={cn("exhibit-line", k === "Client" && "col-span-2")} style={delay(f)}>
                  <dt className="font-mono text-xs text-slate-400">{k}</dt>
                  <dd className="mt-0.5 text-slate-200">{v}</dd>
                </div>
              ))}
            </dl>
            <Links project={project} enter={enter} n={facts.length} />
          </div>
          <div className="lg:col-span-7">
            <Studies project={project} enter={enter} itemClass="browser-float exhibit-frame rounded-none overflow-hidden border border-rule-strong hover:border-accent/60" />
          </div>
        </div>
      </div>
    </Room>
  )
}

// A clinical system with no pictures on show: each module gets its own lit glass case
function CaseRoom({ project, index, total, enter }: RoomProps) {
  const facts = factsOf(project)
  const afterTitle = 2 + Math.min(project.title.split(/\s+/).length, 8)

  return (
    <Room project={project} turn={1} className="room-case py-20 md:py-28">
      <div className="max-w-6xl mx-auto px-5 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        <div className="reveal lg:col-span-4 lg:sticky lg:top-24 self-start min-w-0">
          <Number index={index} total={total} />
          <Title project={project} enter={enter} className="mt-3 text-2xl md:text-3xl" />
          <p className="exhibit-line mt-5 text-slate-300 leading-relaxed text-pretty" style={delay(afterTitle)}>{project.description}</p>
          <dl className="mt-5 space-y-3 text-sm">
            {facts.map(([k, v], f) => (
              <div key={k} className="exhibit-line" style={delay(afterTitle + 1 + f)}>
                <dt className="font-mono text-xs text-slate-400">{k}</dt>
                <dd className="mt-0.5 text-slate-200">{v}</dd>
              </div>
            ))}
          </dl>
          <Links project={project} enter={enter} n={afterTitle + 1 + facts.length} />
        </div>

        <ul className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-5">
          {project.modules.map((module, m) => (
            <li key={module.id} className="reveal" style={{ "--i": m % 2 } as React.CSSProperties}>
              <Link href={`/projects/${project.id}`} onClick={enter(project)} className="vitrine exhibit-frame group relative flex h-full flex-col overflow-hidden border border-rule-strong bg-[var(--exhibit-mat)] p-5 md:p-6 hover:border-accent/60">
                <span aria-hidden className="vitrine-light" />
                <span aria-hidden className="vitrine-glass" />
                <span className="font-mono text-xs text-accent">{String(m + 1).padStart(2, "0")}</span>
                <span className="mt-8 md:mt-12 text-lg font-semibold leading-snug text-foreground">{module.title}</span>
                <span className="mt-2 text-sm leading-relaxed text-slate-300 line-clamp-3">{module.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Room>
  )
}

// A portal of many screens: a strip of them travels past the visitor, who stays pinned in the room
function FilmRoom({ project, index, total, enter }: RoomProps) {
  const facts = factsOf(project)
  const afterTitle = 2 + Math.min(project.title.split(/\s+/).length, 8)
  const frames = project.modules.filter(module => module.image)

  return (
    <Room project={project} turn={1} className="room-film film-pin">
      <div className="film-sticky py-20 md:py-24">
        <div className="reveal max-w-6xl mx-auto px-5 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 lg:items-end">
          <div className="lg:col-span-5 min-w-0">
            <Number index={index} total={total} />
            <Title project={project} enter={enter} className="mt-3 text-2xl md:text-4xl" />
          </div>
          <div className="lg:col-span-7">
            <p className="exhibit-line text-slate-300 leading-relaxed text-pretty line-clamp-4" style={delay(afterTitle)}>{project.description}</p>
            <p className="exhibit-line mt-3 font-mono text-xs text-slate-400" style={delay(afterTitle + 1)}>{facts.map(([, v]) => v).join(" · ")}</p>
            <Links project={project} enter={enter} n={afterTitle + 2} className="mt-4" />
          </div>
        </div>

        <div className="reveal film-strip mt-8 md:mt-10">
          <ol className="film-track">
            {frames.map((module, m) => (
              <li key={module.id} className="film-frame">
                <Link href={`/projects/${project.id}`} onClick={enter(project)} aria-label={`${module.title}, ${project.title}`} className="group block">
                  <span className="exhibit-cover relative block aspect-[16/9] overflow-hidden border border-rule-strong bg-[var(--exhibit-mat)]">
                    <Image
                      src={module.image as string}
                      alt=""
                      fill
                      sizes="(min-width: 768px) 460px, 80vw"
                      className="object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                    />
                  </span>
                  <span className="mt-2.5 flex gap-3 text-sm text-slate-200 transition-colors duration-300 group-hover:text-accent">
                    <span className="font-mono text-xs text-accent pt-0.5">{String(m + 1).padStart(2, "0")}</span>
                    {module.title}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Room>
  )
}

// Nothing to hang, so the words are the work: they come up out of the dark as the visitor scrolls
function PosterRoom({ project, index, total, enter }: RoomProps) {
  const tags = project.tags.split(",").map(tag => tag.trim()).filter(Boolean)
  const words = project.title.split(/\s+/)

  return (
    <Room project={project} turn={0} className="room-poster py-24 md:py-40">
      <div className="reveal max-w-6xl mx-auto px-5 md:px-8">
        <p className="exhibit-line font-mono text-xs text-slate-400" style={delay(0)}>
          <span className="text-accent">No. {index + 1}</span> of {total}
        </p>
        <h2 className="mt-6 text-4xl sm:text-6xl md:text-8xl lg:text-9xl font-semibold leading-none tracking-tight break-words">
          <Link href={`/projects/${project.id}`} onClick={enter(project)}>
            {words.map((word, w) => (
              <span key={w} className="poster-word block" style={delay(w)}>{word}</span>
            ))}
          </Link>
        </h2>
        <div className="mt-10 md:mt-14 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-end">
          <div className="lg:col-span-7">
            <p className="exhibit-line text-lg text-slate-300 leading-relaxed text-pretty" style={delay(1)}>{project.description}</p>
            <Links project={project} enter={enter} n={2} />
          </div>
          {tags.length > 0 && (
            <ul className="lg:col-span-5 flex flex-wrap lg:justify-end gap-x-5 gap-y-1 font-mono text-sm text-accent">
              {tags.map((tag, t) => (
                <li key={tag} className="exhibit-line" style={delay(3 + t)}>{tag}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Room>
  )
}

// A mobile app belongs in the hand, so its screens are shown in phones
function PhoneRoom({ project, index, total, enter }: RoomProps) {
  const mirrored = index % 2 === 1
  return (
    <Room project={project} turn={mirrored ? -1 : 1} className="room-phone py-20 md:py-28">
      <span aria-hidden className={cn("phone-halo", mirrored && "!right-auto !left-[8%]")} />
      <div className="reveal max-w-6xl mx-auto px-5 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className={cn("lg:col-span-5", mirrored && "lg:order-2")}>
          <Number index={index} total={total} />
          <Title project={project} enter={enter} className="mt-5 text-4xl md:text-5xl" />
          <p className="exhibit-line mt-6 text-lg text-slate-300 leading-relaxed text-pretty" style={delay(2)}>{project.description}</p>
          <Links project={project} enter={enter} n={3} />
        </div>
        <div className={cn("lg:col-span-7 min-w-0", mirrored && "lg:order-1")}>
          <PhoneShowcase screens={screensOf(project)} />
        </div>
      </div>
    </Room>
  )
}

// Each work's room suits what it is. Anything new hangs in the classic gallery room, or as a poster with no images.
// An access control system is best understood by using it: a reader on the wall, a door, and cards to tap
function RfidRoom({ project, index, total, enter }: RoomProps) {
  const tags = project.tags.split(",").map(tag => tag.trim()).filter(Boolean)
  const afterTitle = 2 + Math.min(project.title.split(/\s+/).length, 8)

  return (
    <Room project={project} turn={1} className="room-rfid py-20 md:py-28">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="reveal grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 lg:items-end">
          <div className="lg:col-span-6 min-w-0">
            <Number index={index} total={total} />
            <Title project={project} enter={enter} className="mt-3 text-3xl md:text-5xl" />
          </div>
          <div className="lg:col-span-6">
            <p className="exhibit-line text-lg text-slate-300 leading-relaxed text-pretty" style={delay(afterTitle)}>{project.description}</p>
            {tags.length > 0 && (
              <ul className="exhibit-line mt-4 flex flex-wrap gap-x-5 gap-y-1 font-mono text-sm text-accent" style={delay(afterTitle + 1)}>
                {tags.map(tag => <li key={tag}>{tag}</li>)}
              </ul>
            )}
            <Links project={project} enter={enter} n={afterTitle + 2} className="mt-5" />
          </div>
        </div>

        <div className="reveal mt-12 md:mt-16">
          {project.id === "cold-storage-monitoring" ? (
            <ColdStorage />
          ) : project.id === "solar-monitoring" ? (
            <SolarMonitor />
          ) : project.id === "nfc-wifi-card" ? (
            <WifiCardDemo />
          ) : (
            <RfidReader />
          )}
        </div>
      </div>
    </Room>
  )
}

const rooms: Record<string, (props: RoomProps) => React.ReactNode> = {
  "icpep-se-psu": CircuitRoom,
  "dm3-system": BrowserRoom,
  "dm3-app": CaseRoom,
  "home-health-system": FilmRoom,
  "rfid-access-control": RfidRoom,
  "cold-storage-monitoring": RfidRoom, // Same IoT room, with the cold storage scene in it
  "solar-monitoring": RfidRoom, // and the solar scene
  "nfc-wifi-card": RfidRoom, // and the NFC/QR Wi-Fi card scene
}

export default function ExhibitRoom(props: RoomProps) {
  const isApp = props.project.category === "MOBILE" && screensOf(props.project).length > 0
  const Style = rooms[props.project.id] ?? (isApp ? PhoneRoom : shotsOf(props.project).length > 0 ? GalleryRoom : PosterRoom)
  return <Style {...props} />
}
