"use client";

import Link from "next/link";
import { useState } from "react";
import { cn, stagger } from "@/lib/utils";
import PageHeader from "@/components/PageHeader";
import CertificatePreview from "@/components/CertificatePreview";
import type { Certificate } from "@/data/types";

export default function CertificatesClient({ certificates }: { certificates: Certificate[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIssuer, setSelectedIssuer] = useState<string | null>(null);

  const issuers = Array.from(new Set(certificates.map((c) => c.issuer).filter(Boolean)));

  const term = searchTerm.toLowerCase();
  const filteredCertificates = certificates.filter((cert) => {
    const matchesSearch =
      cert.title.toLowerCase().includes(term) ||
      (cert.issuer && cert.issuer.toLowerCase().includes(term)) ||
      (cert.skills && cert.skills.some((s) => s.toLowerCase().includes(term)));
    const matchesIssuer = !selectedIssuer || cert.issuer === selectedIssuer;
    return matchesSearch && matchesIssuer;
  }).sort((a, b) => (b.subCerts?.length ? 1 : 0) - (a.subCerts?.length ? 1 : 0)); // Programs first, single credentials after

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 pt-28 md:pt-36 pb-12">
      <PageHeader
        title="Certificates"
        intro="Professional certificates, programs and eligibility I've earned. Each links to its details or the issuer's verification page."
      />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-rule pb-3">
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {[null, ...issuers].map((issuer) => (
            <button
              key={issuer ?? "all"}
              onClick={() => setSelectedIssuer(issuer)}
              className={cn(
                "text-sm transition-colors",
                selectedIssuer === issuer
                  ? "text-foreground underline decoration-accent decoration-2 underline-offset-[10px]"
                  : "text-slate-500 hover:text-foreground"
              )}
            >
              {issuer ?? "All"}
            </button>
          ))}
        </div>
        <label className="block md:w-64">
          <span className="sr-only">Search certificates</span>
          <input
            type="search"
            placeholder="Search title or skill"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-transparent border-0 border-b border-rule-strong px-0 py-1.5 text-sm text-foreground placeholder:text-slate-400 focus:outline-none focus:border-accent"
          />
        </label>
      </div>

      <ul>
        {filteredCertificates.map((cert, i) => (
          <li key={cert.id} style={stagger(i)} className="reveal border-b border-rule py-8 md:py-10 grid grid-cols-1 md:grid-cols-[300px_1fr] gap-5 md:gap-10">
            <Link href={`/certificates/${cert.id}`} tabIndex={-1} aria-hidden className="group block self-start">
              <CertificatePreview certificate={cert} />
            </Link>
            <div>
              <h2 className="text-xl md:text-2xl font-semibold leading-tight tracking-tight">
                <Link href={`/certificates/${cert.id}`} className="hover:text-accent transition-colors">
                  {cert.title}
                </Link>
              </h2>
              <p className="text-sm text-slate-400 mt-1.5">{[cert.issuer, cert.date].filter(Boolean).join(" · ")}</p>
              {cert.description && (
                <p className="mt-4 text-slate-300 leading-relaxed max-w-2xl line-clamp-3">{cert.description}</p>
              )}
              {cert.skills && cert.skills.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2 font-mono text-xs text-slate-300">
                  {cert.skills.slice(0, 5).map((skill) => (
                    <li key={skill} className="px-2 py-1 bg-surface/40 border border-rule/60 text-slate-400 select-none">{skill}</li>
                  ))}
                  {cert.skills.length > 5 && <li className="px-2 py-1 text-slate-400">+{cert.skills.length - 5} more</li>}
                </ul>
              )}
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <Link href={`/certificates/${cert.id}`} className="ink-link">
                  {cert.subCerts && cert.subCerts.length > 0 ? `Details · ${cert.subCerts.length} courses` : "Details"}
                </Link>
                {cert.link && (
                  <a href={cert.link} target="_blank" rel="noopener noreferrer" className="ink-link">
                    Verify ↗
                  </a>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      {filteredCertificates.length === 0 && (
        <p className="py-16 text-slate-500">Nothing matches that search.</p>
      )}
    </div>
  );
}
