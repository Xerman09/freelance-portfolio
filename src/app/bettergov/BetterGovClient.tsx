"use client";

import BetterGovMap from "@/components/BetterGovMap";
import BetterGovSection from "@/components/BetterGovSection";
import {
  PH_TOTAL_LGUS,
  PH_TOTAL_PROVINCES,
  betterGovInfo,
  betterGovProjects,
  betterGovProvinceProjects,
} from "@/data/betterGov";

export default function BetterGovClient() {
  const totalPortals =
    betterGovProvinceProjects.length + betterGovProjects.length;
  const activeCount = [
    ...betterGovProvinceProjects,
    ...betterGovProjects,
  ].filter((p) => p.status === "Active").length;
  const wipCount = totalPortals - activeCount;
  const totalProvinceLgus = betterGovProvinceProjects.reduce(
    (sum, p) => sum + p.municipalityCount,
    0
  );
  const totalMunicipalities = totalProvinceLgus + betterGovProjects.length;
  const totalBarangays = betterGovProjects.reduce(
    (sum, p) => sum + p.barangayCount,
    0
  );

  return (
    <div className="pt-28 md:pt-36 pb-12">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        {/* Page Header */}
        <header className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-slate-400">
            <span className="text-accent uppercase tracking-wider">
              Civic Technology · {betterGovInfo.organization}
            </span>
            <span className="inline-flex items-center gap-1.5 border border-accent/70 bg-accent/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-accent">
              <span className="relative h-1.5 w-1.5 bg-accent pulse" />
              1 Active · 2 Work in Progress
            </span>
            <span aria-hidden>·</span>
            <a
              href={betterGovInfo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-accent transition-colors"
            >
              bettergov.ph ↗
            </a>
          </div>

          <h1 className="mt-4 font-display text-4xl md:text-6xl leading-[1.02] text-foreground">
            BetterGov Contributions
          </h1>

          <p className="mt-6 text-lg text-slate-300 leading-relaxed text-pretty">
            {betterGovInfo.summary}
          </p>
        </header>

        {/* Summary Metrics Strip */}
        <dl className="mt-10 grid grid-cols-2 sm:grid-cols-4 border border-rule-strong bg-[var(--exhibit-mat)] divide-y sm:divide-y-0 sm:divide-x divide-rule">
          <div className="p-4 md:p-5">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Portals Created
            </dt>
            <dd className="mt-1 font-display text-2xl text-accent">
              {totalPortals}{" "}
              <span className="font-mono text-xs text-slate-500">
                {activeCount} Active · {wipCount} WIP
              </span>
            </dd>
          </div>
          <div className="p-4 md:p-5">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              PH Provinces
            </dt>
            <dd className="mt-1 font-display text-2xl text-foreground">
              2{" "}
              <span className="font-mono text-xs text-slate-500">
                / {PH_TOTAL_PROVINCES} ({((2 / PH_TOTAL_PROVINCES) * 100).toFixed(1)}%)
              </span>
            </dd>
          </div>
          <div className="p-4 md:p-5">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              PH Municipalities &amp; Cities
            </dt>
            <dd className="mt-1 font-display text-2xl text-foreground">
              {totalMunicipalities}{" "}
              <span className="font-mono text-xs text-slate-500">
                / {PH_TOTAL_LGUS.toLocaleString()} (
                {((totalMunicipalities / PH_TOTAL_LGUS) * 100).toFixed(2)}%)
              </span>
            </dd>
          </div>
          <div className="p-4 md:p-5">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Barangays Reached
            </dt>
            <dd className="mt-1 font-display text-2xl text-foreground">
              {totalBarangays}
            </dd>
          </div>
        </dl>

        {/* Interactive 3-Level Province / Municipality / Barangay Map */}
        <div className="mt-12">
          <BetterGovMap />
        </div>
      </div>

      {/* Detailed Civic Project Exhibits */}
      <div className="mt-20">
        <BetterGovSection />
      </div>
    </div>
  );
}
