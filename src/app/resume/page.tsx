import type { Metadata } from "next"
import Link from "next/link"
import PrintButton from "@/components/PrintButton"
import { portfolioData } from "@/data/portfolio"
import { getFeaturedProjects } from "@/data/projects"
import { certificates } from "@/data/certificates"
import { formatDay } from "@/lib/dates"

export const metadata: Metadata = {
  title: "Résumé",
  description: "Résumé of Erman Ace Cerujano — full-stack developer and systems administrator.",
  alternates: { canonical: "/resume" },
  openGraph: {
    title: "Résumé — Erman Ace Cerujano",
    description: "Résumé of Erman Ace Cerujano — full-stack developer and systems administrator.",
    url: "/resume",
  },
}

// Placeholder social URLs ("https://github.com") aren't worth printing
const isProfileUrl = (url: string) => {
  try { return new URL(url).pathname.replace(/\/$/, "").length > 0 } catch { return false }
}

const firstSentence = (s: string) => s.split(/(?<=\.)\s+/)[0]

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="resume-block grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-2 sm:gap-8 border-t border-rule py-7">
      <h2 className="font-mono text-xs uppercase tracking-wider text-slate-500 sm:pt-1">{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

export default function ResumePage() {
  const { bio, skills } = portfolioData
  const projects = getFeaturedProjects()

  const contact = [
    { label: bio.email, href: `mailto:${bio.email}` },
    { label: bio.phone, href: `tel:${bio.phone.replace(/\s/g, "")}` },
    { label: "Rosales, Pangasinan, Philippines" },
    ...(isProfileUrl(bio.socials.github) ? [{ label: bio.socials.github.replace(/^https?:\/\//, ""), href: bio.socials.github }] : []),
    ...(isProfileUrl(bio.socials.linkedin) ? [{ label: bio.socials.linkedin.replace(/^https?:\/\//, ""), href: bio.socials.linkedin }] : []),
  ]

  const skillRows: [string, string[]][] = [
    ["Frontend", skills.frontend],
    ["Backend", skills.backend],
    ["Database", skills.database],
    ["DevOps", skills.devops],
    ["Hosting", skills.server],
    ["Domains", skills.systems],
  ]

  return (
    <div className="resume max-w-4xl mx-auto px-5 md:px-8 pt-28 md:pt-36 pb-12">
      <div className="no-print flex items-center justify-between gap-4 mb-10">
        <Link href="/" className="font-mono text-xs text-slate-500 hover:text-foreground">← Home</Link>
        <PrintButton className="px-4 py-2 bg-accent text-background text-sm font-semibold hover:bg-foreground transition-colors" />
      </div>

      <header className="pb-8">
        <h1 className="font-sans font-semibold text-4xl md:text-5xl tracking-[-0.03em]">{bio.name}</h1>
        <p className="mt-2 text-lg text-slate-300">Full-stack Developer & Systems Administrator · Computer Engineer, {bio.title}</p>
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-400">
          {contact.map((c) =>
            c.href ? (
              <a key={c.label} href={c.href} className="hover:text-foreground">{c.label}</a>
            ) : (
              <span key={c.label}>{c.label}</span>
            )
          )}
        </p>
      </header>

      <Block title="Summary">
        <p className="text-slate-300 leading-relaxed">
          Full-stack developer and systems administrator who builds ERP, CRM and healthcare platforms end to end — database,
          API and interface — and runs the Linux infrastructure they&apos;re deployed on.
        </p>
      </Block>

      <Block title="Selected projects">
        <ul className="space-y-4">
          {projects.map((p) => (
            <li key={p.id} className="resume-keep">
              <p className="font-semibold text-foreground">
                {p.title}
                {p.client?.name && <span className="font-normal text-slate-500"> — for {p.client.name}</span>}
              </p>
              <p className="text-sm text-slate-400 leading-relaxed">{firstSentence(p.description)}</p>
              {p.techStack.length > 0 && (
                <p className="mt-0.5 font-mono text-xs text-slate-500">{p.techStack.map((t) => t.name).join(" · ")}</p>
              )}
            </li>
          ))}
        </ul>
      </Block>

      <Block title="Skills">
        <dl className="space-y-1.5 text-sm">
          {skillRows.map(([label, items]) => (
            <div key={label} className="grid grid-cols-[90px_1fr] gap-4">
              <dt className="text-slate-500">{label}</dt>
              <dd className="text-slate-300">{items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </Block>

      <Block title="Education">
        <p className="font-semibold text-foreground">Master of Science in Management Engineering</p>
        <p className="text-sm text-slate-400">PHINMA University of Pangasinan, Dagupan City Campus · In progress</p>
        <p className="mt-3 font-semibold text-foreground">BS Computer Engineering</p>
        <p className="text-sm text-slate-400">Major in System and Network Administration · Pangasinan State University, Urdaneta City Campus · 2021–2025</p>
      </Block>

      <Block title="Certifications">
        <ul className="space-y-1.5 text-sm">
          {certificates.map((c) => (
            <li key={c.id} className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-x-4">
              <span className="text-slate-300">{c.title} <span className="text-slate-500">— {c.issuer}</span></span>
              {c.date && <span className="font-mono text-xs text-slate-500 shrink-0">{formatDay(c.date)}</span>}
            </li>
          ))}
        </ul>
      </Block>
    </div>
  )
}
