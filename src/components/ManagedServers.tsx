"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { managedOrgs, managedSites, type ManagedOrg, type ManagedSite } from "@/data/managedSites";
import { stagger } from "@/lib/utils";

const RACK_UNITS = Math.max(...managedOrgs.map((org) => org.sites.length));

// Hardware drawn for the look of the room. None of it reflects the real state of a server.
function Lights({ count, className }: { count: number; className: string }) {
  return Array.from({ length: count }, (_, i) => <span key={i} className={className} />);
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-mono text-xs text-slate-400">{label}</dt>
      <dd className="mt-1 text-sm text-slate-300">{children}</dd>
    </div>
  );
}

// The label on a pulled-out unit: everything known about that one site
function UnitDetails({ org, site }: { org: ManagedOrg; site: ManagedSite }) {
  const rack = managedOrgs.indexOf(org) + 1;
  const unit = org.sites.indexOf(site) + 1;

  return (
    <div key={site.host} className="unit-details grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)] gap-x-12 gap-y-6">
      <div className="min-w-0">
        <p className="font-mono text-xs text-slate-400">
          Rack {rack} · Unit {unit} · <span className="text-accent">{site.kind}</span>
        </p>
        <h4 className="mt-3 text-xl md:text-2xl font-semibold text-foreground text-balance">{site.purpose}</h4>
        <a
          href={`https://${site.host}`}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="group mt-1 inline-block font-mono text-sm text-slate-300 break-all transition-colors duration-300 hover:text-accent"
        >
          {site.host}{" "}
          <span
            aria-hidden
            className="inline-block transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          >
            ↗
          </span>
        </a>
        <p className="mt-4 text-base leading-relaxed text-slate-300 text-pretty">{site.about}</p>
        {site.project && (
          <Link href={site.project.href} className="ink-link inline-block mt-4 text-sm">
            Project: {site.project.label} →
          </Link>
        )}
      </div>

      <div className="min-w-0">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
          <Fact label="Organization">{org.name}</Fact>
          <Fact label="Hosting">{site.hosting}</Fact>
          <Fact label="Platform">{site.platform}</Fact>
          {site.runtime && <Fact label="Application">{site.runtime}</Fact>}
          <Fact label="Certificate">Let&apos;s Encrypt</Fact>
        </dl>
        <p className="mt-5 text-sm leading-relaxed text-slate-400 text-pretty">{org.about}</p>
      </div>
    </div>
  );
}

function Rack({
  org,
  index,
  selected,
  onSelect,
}: {
  org: ManagedOrg;
  index: number;
  selected: string;
  onSelect: (host: string) => void;
}) {
  const current = org.sites.find((site) => site.host === selected);

  return (
    <div id={org.slug} className="rack-wrap scroll-mt-24">
      <span aria-hidden className="rack-cables">
        <Lights count={5} className="rack-cable" />
      </span>

      <div className="rack reveal" style={{ ...stagger(index), "--u": index * 2 } as React.CSSProperties}>
        <span aria-hidden className="rack-cap" />
        <div className="rack-head">
          <h3 className="rack-name">{org.name}</h3>
          <p className="rack-count">
            Rack {index + 1} · {org.sites.length} {org.sites.length === 1 ? "site" : "sites"}
          </p>
        </div>

        <div aria-hidden className="rack-switch">
          <span className="rack-switch-ports">
            <Lights count={24} className="port" />
          </span>
        </div>

        <ul className="rack-bay">
          {org.sites.map((site, unit) => (
            <li key={site.host} data-u={unit + 1}>
              <button
                type="button"
                aria-pressed={site.host === selected}
                onClick={() => onSelect(site.host)}
                className="unit"
                style={{ "--u": index * 2 + unit } as React.CSSProperties}
              >
                {/* The chassis lid and slide rails, seen once the unit is pulled out */}
                <span aria-hidden className="unit-lid" />
                <span aria-hidden className="unit-leds">
                  <span className="led led-power" />
                  <span className="led led-activity" />
                </span>
                <span className="min-w-0">
                  <span className="unit-host">{site.host}</span>
                  <span className="unit-purpose">{site.purpose}</span>
                  <span className="unit-tag">
                    <span className="sr-only">Hosted on </span>
                    {site.hosting}
                  </span>
                </span>
                <span aria-hidden className="unit-bays">
                  <Lights count={8} className="bay" />
                </span>
              </button>
            </li>
          ))}
          {/* Empty slots keep every cabinet the same height, as blanking panels do in a real rack */}
          {Array.from({ length: RACK_UNITS - org.sites.length }, (_, i) => (
            <li key={i} aria-hidden data-u={org.sites.length + i + 1} className="unit-blank hidden md:block" />
          ))}
        </ul>
        <span aria-hidden className="rack-base" />
      </div>

      {current && (
        <div className="server-panel md:hidden mt-3">
          <UnitDetails org={org} site={current} />
        </div>
      )}
    </div>
  );
}

// The Work page's server management section: a data center aisle with one cabinet per organization,
// and each managed site as a unit that pulls out to show its details.
export default function ManagedServers({ title }: { title: string }) {
  const [selected, setSelected] = useState(managedSites[0].host);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [aisleOverflow, setAisleOverflow] = useState({
    canLeft: false,
    canRight: false,
    hasOverflow: false,
  });

  const room = useRef<HTMLElement>(null);
  const aisleRef = useRef<HTMLDivElement>(null);

  const org = managedOrgs.find((o) => o.sites.some((site) => site.host === selected)) ?? managedOrgs[0];
  const site = org.sites.find((s) => s.host === selected) ?? org.sites[0];
  const signIn = managedSites.filter((s) => s.kind === "Sign-in system").length;
  const glance = [
    { label: "Sites", value: managedSites.length },
    { label: "Organizations", value: managedOrgs.length },
    { label: "Sign-in systems", value: signIn },
    { label: "Public websites", value: managedSites.length - signIn },
  ];

  // Track horizontal aisle overflow so scroll controls appear automatically when racks exceed viewport width
  useEffect(() => {
    const el = aisleRef.current;
    if (!el) return;
    const measure = () => {
      const hasOverflow = el.scrollWidth > el.clientWidth + 4;
      setAisleOverflow({
        hasOverflow,
        canLeft: el.scrollLeft > 4,
        canRight: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
      });
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      ro.disconnect();
    };
  }, []);

  // Close directory modal on Escape
  useEffect(() => {
    if (!directoryOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDirectoryOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [directoryOpen]);

  // A link to one organization's rack also pulls out that rack's first unit
  useEffect(() => {
    const follow = () => {
      const linked = managedOrgs.find((o) => `#${o.slug}` === window.location.hash);
      if (linked) setSelected(linked.sites[0].host);
    };
    const frame = requestAnimationFrame(follow);
    window.addEventListener("hashchange", follow);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", follow);
    };
  }, []);

  const scrollAisle = (dir: -1 | 1) => {
    aisleRef.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  };

  // The details can open below the fold, so bring them into view
  const pullOut = (host: string) => {
    setSelected(host);
    requestAnimationFrame(() => {
      const panels = room.current?.querySelectorAll<HTMLElement>(".server-panel") ?? [];
      Array.from(panels).find((panel) => panel.offsetParent)?.scrollIntoView({ block: "nearest" });
    });
  };

  return (
    <section
      ref={room}
      id="servers"
      className="room-servers relative isolate overflow-clip border-t border-rule scroll-mt-14 py-16 md:py-24"
    >
      <span aria-hidden className="draw-rule" style={{ top: 0 }} />
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-7">
            <h2 className="reveal font-display text-3xl md:text-5xl leading-[1.05] text-balance">{title}</h2>
            <p className="reveal mt-5 text-lg leading-relaxed text-slate-300 text-pretty">
              The live websites and sign-in systems I manage on the server side. Each cabinet is an organization and
              each unit is a site. Select one to see what it does and what it runs on.
            </p>
          </div>
          <div className="reveal lg:col-span-5 space-y-3">
            <dl className="grid grid-cols-4 gap-x-4 border-y border-rule py-4">
              {glance.map((item) => (
                <div key={item.label} className="flex flex-col-reverse justify-end">
                  <dt className="mt-1 font-mono text-xs leading-snug text-slate-400">{item.label}</dt>
                  <dd className="font-display text-2xl md:text-3xl text-foreground">{item.value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDirectoryOpen(true)}
                className="px-3 py-1.5 border border-rule-strong bg-surface font-mono text-xs text-foreground hover:border-accent hover:text-accent transition-colors cursor-pointer"
              >
                View All Sites Directory ↗
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-10 md:mt-14 relative">
        <div aria-hidden className="dc-tray" />
        <span aria-hidden className="dc-floor" />

        <div className="max-w-[104rem] mx-auto px-5 md:px-8">
          <div ref={aisleRef} className="dc-aisle-scroll">
            <div className="dc-aisle-inner">
              <div aria-hidden className="dc-lamps reveal hidden md:grid dc-aisle-grid">
                {managedOrgs.map((o, i) => (
                  <span key={o.slug} className="dc-lamp" style={{ "--l": i } as React.CSSProperties} />
                ))}
              </div>

              <div className="dc-row dc-aisle-grid relative">
                {managedOrgs.map((o, i) => (
                  <Rack key={o.slug} org={o} index={i} selected={selected} onSelect={pullOut} />
                ))}
              </div>
            </div>
          </div>

          {aisleOverflow.hasOverflow && (
            <div className="hidden md:flex items-center justify-between gap-4 mt-4 font-mono text-xs text-slate-400">
              <span>
                {managedOrgs.length} Cabinets · Scroll horizontally to inspect all racks
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollAisle(-1)}
                  disabled={!aisleOverflow.canLeft}
                  className="px-3 py-1 border border-rule-strong bg-surface text-foreground hover:border-accent hover:text-accent transition-colors cursor-pointer disabled:opacity-35"
                >
                  ← Prev Rack
                </button>
                <button
                  type="button"
                  onClick={() => scrollAisle(1)}
                  disabled={!aisleOverflow.canRight}
                  className="px-3 py-1 border border-rule-strong bg-surface text-foreground hover:border-accent hover:text-accent transition-colors cursor-pointer disabled:opacity-35"
                >
                  Next Rack →
                </button>
              </div>
            </div>
          )}

          <div className="relative hidden md:block mt-16 xl:mt-20 max-w-6xl mx-auto">
            <span aria-hidden className="panel-cable" />
            <div aria-live="polite" className="server-panel">
              <UnitDetails org={org} site={site} />
            </div>
          </div>
        </div>
      </div>

      {/* Managed Sites Directory Modal (factual inventory only) */}
      {directoryOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Managed Sites Directory"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 md:p-8"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDirectoryOpen(false);
            }}
          >
            <div className="w-full max-w-5xl max-h-[85vh] flex flex-col border border-[#303a40] bg-[#0a0e11] text-[#eef2ef] shadow-2xl">
              <div className="px-5 py-4 border-b border-[#1b2227] flex items-center justify-between gap-4 bg-[#0e1316]">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#56d98a]">
                    Server Inventory
                  </p>
                  <h3 className="text-lg font-semibold mt-0.5">
                    Managed Sites ({managedSites.length} sites · {managedOrgs.length} organizations)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDirectoryOpen(false)}
                  className="px-3 py-1.5 border border-[#303a40] font-mono text-xs text-slate-300 hover:border-white hover:text-white cursor-pointer"
                >
                  Close [ESC]
                </button>
              </div>

              <div className="overflow-auto p-5">
                <table className="w-full text-left border-collapse font-mono text-xs">
                  <thead>
                    <tr className="border-b border-[#1b2227] text-slate-400 uppercase text-[10px] tracking-wider">
                      <th className="py-2 pr-3">Host</th>
                      <th className="py-2 pr-3">Organization</th>
                      <th className="py-2 pr-3">Type</th>
                      <th className="py-2 pr-3">Hosting</th>
                      <th className="py-2 pr-3">Platform</th>
                      <th className="py-2 pr-3">Runtime</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1b2227]">
                    {managedOrgs.flatMap((o) =>
                      o.sites.map((s) => (
                        <tr key={s.host} className="hover:bg-[#12181c] transition-colors">
                          <td className="py-3 pr-3 font-semibold text-[#eef2ef]">
                            <a
                              href={`https://${s.host}`}
                              target="_blank"
                              rel="noopener noreferrer nofollow"
                              className="hover:text-[#56d98a] transition-colors"
                            >
                              {s.host} ↗
                            </a>
                          </td>
                          <td className="py-3 pr-3 text-slate-400">{o.name}</td>
                          <td className="py-3 pr-3 text-slate-300">{s.kind}</td>
                          <td className="py-3 pr-3 text-slate-300">{s.hosting}</td>
                          <td className="py-3 pr-3 text-slate-300">{s.platform}</td>
                          <td className="py-3 pr-3 text-slate-400">{s.runtime ?? "—"}</td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setSelected(s.host);
                                setDirectoryOpen(false);
                              }}
                              className="px-2.5 py-1 border border-[#56d98a]/50 text-[10px] uppercase text-[#56d98a] hover:bg-[#56d98a] hover:text-[#06080a] cursor-pointer"
                            >
                              Select
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
