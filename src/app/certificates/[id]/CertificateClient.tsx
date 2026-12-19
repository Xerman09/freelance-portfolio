"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import PageHeader from "@/components/PageHeader"
import CertificatePreview from "@/components/CertificatePreview"
import { Certificate } from "@/data/types"

export default function CertificateClient({ certificate }: { certificate: Certificate }) {
  const subCerts = certificate.subCerts ?? []
  const [active, setActive] = useState(0)
  const selected = subCerts[active]

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 pt-28 md:pt-36 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-12 lg:gap-16 items-start">
        <div>
          <PageHeader
            back={{ href: "/certificates", label: "Certificates" }}
            meta={[certificate.issuer, certificate.date].filter(Boolean).join(" · ")}
            title={<span className="text-4xl md:text-6xl">{certificate.title}</span>}
            intro={certificate.description}
          />

          {certificate.skills && certificate.skills.length > 0 && (
            <dl className="border-t border-rule pt-6 grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-2 sm:gap-6">
              <dt className="text-sm text-slate-500">Skills covered</dt>
              <dd className="text-foreground">{certificate.skills.join(", ")}</dd>
            </dl>
          )}

          {certificate.link && (
            <a href={certificate.link} target="_blank" rel="noopener noreferrer" className="ink-link inline-block mt-8">
              Verify with {certificate.issuer} ↗
            </a>
          )}
        </div>

        <figure className="lg:sticky lg:top-24">
          <CertificatePreview certificate={certificate} alt={`${certificate.title} certificate`} />
        </figure>
      </div>

      {subCerts.length > 0 && selected && (
        <section className="mt-24 border-t border-rule pt-14">
          <h2 className="label-comment font-mono text-sm lowercase text-slate-500 mb-8">
            Courses in this program · {subCerts.length}
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-10 lg:gap-14">
            <ol className="border-t border-rule">
              {subCerts.map((sub, i) => (
                <li key={sub.id || i}>
                  <button
                    onClick={() => setActive(i)}
                    aria-current={active === i ? "true" : undefined}
                    className={cn(
                      "w-full text-left py-3 pl-4 border-b border-rule border-l-2 flex gap-3 transition-colors",
                      active === i ? "border-l-accent text-foreground" : "border-l-transparent text-slate-500 hover:text-foreground"
                    )}
                  >
                    <span className="font-mono text-xs pt-1 shrink-0">{String(i + 1).padStart(2, "0")}</span>
                    <span className="text-sm leading-snug">{sub.title}</span>
                  </button>
                </li>
              ))}
            </ol>

            <article>
              <p className="font-mono text-xs text-slate-500 mb-3">
                Course {active + 1} of {subCerts.length}{selected.date && ` · ${selected.date}`}
              </p>
              <h3 className="font-display text-2xl md:text-3xl leading-tight">{selected.title}</h3>
              {selected.description && (
                <p className="mt-4 text-slate-400 leading-relaxed max-w-2xl">{selected.description}</p>
              )}
              {selected.image && (
                <img src={selected.image} alt={`${selected.title} certificate`} className="mt-8 w-full h-auto bg-white border border-rule p-4" />
              )}

              <div className="mt-8 pt-5 border-t border-rule flex items-center justify-between gap-4 text-sm">
                <button
                  onClick={() => setActive(Math.max(0, active - 1))}
                  disabled={active === 0}
                  className="text-slate-500 hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  ← Previous
                </button>
                {selected.link && (
                  <a href={selected.link} target="_blank" rel="noopener noreferrer" className="ink-link">
                    Verify course ↗
                  </a>
                )}
                <button
                  onClick={() => setActive(Math.min(subCerts.length - 1, active + 1))}
                  disabled={active === subCerts.length - 1}
                  className="text-slate-500 hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  Next →
                </button>
              </div>
            </article>
          </div>
        </section>
      )}
    </div>
  )
}
