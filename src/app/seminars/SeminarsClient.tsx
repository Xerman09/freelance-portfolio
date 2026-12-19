"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ExhibitRail from "@/components/ExhibitRail";
import { formatDay } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Seminar } from "@/data/types";

const MOTES = 6; // Specks of dust drifting in each pool of gallery light

const delay = (n: number) => ({ "--n": n } as React.CSSProperties);

type ParsedMeta = {
  venue: string | null;
  certificateId: string | null;
  notes: string | null;
  orgPrimary: string;
  orgPartner: string | null;
  topics: string[];
};

function parseMeta(seminar: Seminar): ParsedMeta {
  let venue: string | null = null;
  let certificateId: string | null = null;
  const remaining: string[] = [];

  if (seminar.description) {
    const parts = seminar.description
      .split(/\s*[•|]\s*/)
      .map((p) => p.trim())
      .filter(Boolean);
    for (const part of parts) {
      const venueMatch = part.match(/^Venue:\s*(.+)$/i);
      const idMatch = part.match(/^Certificate ID:\s*(.+)$/i);
      if (venueMatch) venue = venueMatch[1].trim();
      else if (idMatch) certificateId = idMatch[1].trim();
      else remaining.push(part);
    }
  }

  // Split "University of the Philippines ... (in partnership with Philippine Data Guardians)"
  let orgPrimary = seminar.organization;
  let orgPartner: string | null = null;
  const partnerMatch = seminar.organization.match(
    /^(.*?)\s*\((?:in partnership with\s+)?([^)]+)\)\s*$/i
  );
  if (partnerMatch) {
    orgPrimary = partnerMatch[1].trim();
    orgPartner = partnerMatch[2].trim();
  }

  // Derive topic tags from title & organization for technical rooms
  const text = `${seminar.title} ${seminar.organization}`.toLowerCase();
  const topics: string[] = [];
  if (text.includes("cloud")) topics.push("Cloud Architecture");
  if (text.includes("ai") || text.includes("artificial intelligence"))
    topics.push("Artificial Intelligence");
  if (text.includes("startup")) topics.push("Scalable Startups");
  if (text.includes("frontier tech")) topics.push("Frontier Tech");
  if (text.includes("digital transformation"))
    topics.push("Digital Transformation");
  if (text.includes("human support") || text.includes("responsibly"))
    topics.push("Responsible AI");
  if (text.includes("ict industry development bureau") || text.includes("iidb"))
    topics.push("ICT Industry Development Bureau");
  else if (text.includes("dict")) topics.push("Cybersecurity Bureau");
  if (/\bweb\b/.test(text)) topics.push("Modern Web Architecture");
  if (venue) topics.push(venue);

  return {
    venue,
    certificateId,
    notes: remaining.length > 0 ? remaining.join(" · ") : null,
    orgPrimary,
    orgPartner,
    topics,
  };
}

function yearOf(seminar: Seminar): string {
  const match = seminar.date?.match(/\b(19|20)\d{2}\b/);
  return match ? match[0] : "Other";
}

// A soft light follows the mouse around the room
function trackRoom(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - box.top}px`);
}

// The frame leans toward the mouse, and a glare slides across its surface
function tiltFrame(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const box = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width;
  const y = (e.clientY - box.top) / box.height;
  e.currentTarget.style.setProperty("--ry", `${(x - 0.5) * 7}deg`);
  e.currentTarget.style.setProperty("--rx", `${(0.5 - y) * 5}deg`);
  e.currentTarget.style.setProperty("--gx", `${x * 100}%`);
  e.currentTarget.style.setProperty("--gy", `${y * 100}%`);
}

function resetFrame(e: React.PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty("--ry", "0deg");
  e.currentTarget.style.setProperty("--rx", "0deg");
}

function Spot() {
  return (
    <span
      aria-hidden
      className="exhibit-spot absolute -inset-x-[12%] -top-20 md:-top-28 -bottom-[12%] -z-10"
    >
      {Array.from({ length: MOTES }, (_, m) => (
        <span key={m} className="exhibit-mote" />
      ))}
    </span>
  );
}

function NumberPlaque({ index, total }: { index: number; total: number }) {
  return (
    <>
      <p
        className="exhibit-line font-mono text-xs text-slate-400"
        style={delay(0)}
      >
        <span className="text-accent">No. {index + 1}</span> of {total}
      </p>
      <span
        aria-hidden
        className="exhibit-tick block mt-3 h-px w-10 bg-accent"
      />
    </>
  );
}

function RoomTitle({
  seminar,
  onInspect,
  className,
  first = 1,
}: {
  seminar: Seminar;
  onInspect: (seminar: Seminar) => void;
  className?: string;
  first?: number;
}) {
  const words = seminar.title.split(/\s+/);
  return (
    <h2
      className={cn(
        "font-semibold leading-tight tracking-tight text-balance",
        className
      )}
    >
      {seminar.image ? (
        <button
          type="button"
          onClick={() => onInspect(seminar)}
          className="text-left hover:text-accent transition-colors duration-300 cursor-pointer"
        >
          {words.map((word, w) => (
            <span key={w}>
              <span className="word">
                <span
                  className="exhibit-word-in"
                  style={delay(first + Math.min(w, 7))}
                >
                  {word}
                </span>
              </span>{" "}
            </span>
          ))}
        </button>
      ) : (
        words.map((word, w) => (
          <span key={w}>
            <span className="word">
              <span
                className="exhibit-word-in"
                style={delay(first + Math.min(w, 7))}
              >
                {word}
              </span>
            </span>{" "}
          </span>
        ))
      )}
    </h2>
  );
}

function RoomActions({
  seminar,
  meta,
  n,
  copiedId,
  onCopyId,
  onInspect,
}: {
  seminar: Seminar;
  meta: ParsedMeta;
  n: number;
  copiedId: string | null;
  onCopyId: (id: string) => void;
  onInspect: (seminar: Seminar) => void;
}) {
  return (
    <div
      className="exhibit-line mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold"
      style={delay(n)}
    >
      {seminar.image && (
        <button
          type="button"
          onClick={() => onInspect(seminar)}
          className="group/more text-foreground hover:text-accent transition-colors duration-300 cursor-pointer"
        >
          Inspect certificate{" "}
          <span
            aria-hidden
            className="inline-block transition-transform duration-300 group-hover/more:translate-x-1"
          >
            →
          </span>
        </button>
      )}
      {seminar.link && (
        <a
          href={seminar.link}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-xs font-normal text-slate-300 hover:text-accent transition-colors duration-300"
        >
          Verify authenticity ↗
        </a>
      )}
      {meta.certificateId && (
        <button
          type="button"
          onClick={() => onCopyId(meta.certificateId!)}
          className="font-mono text-xs font-normal text-slate-400 hover:text-accent transition-colors duration-300 cursor-pointer"
        >
          {copiedId === meta.certificateId ? "Copied ID ✓" : "Copy ID"}
        </button>
      )}
    </div>
  );
}

type SeminarRoomProps = {
  seminar: Seminar;
  index: number;
  total: number;
  copiedId: string | null;
  onCopyId: (id: string) => void;
  onInspect: (seminar: Seminar) => void;
};

/*
  1. The Classic Gallery Room:
  A matted certificate frame under a warm gallery spotlight, unveiled by two parting curtains,
  with three lit glass vitrine plaques below detailing the host institution, partner, and verification.
*/
function GallerySeminarRoom({
  seminar,
  index,
  total,
  copiedId,
  onCopyId,
  onInspect,
}: SeminarRoomProps) {
  const mirrored = index % 2 === 1;
  const meta = parseMeta(seminar);
  const afterTitle = 2 + Math.min(seminar.title.split(/\s+/).length, 8);

  const facts: [string, string][] = [
    ["Host Institution", meta.orgPrimary],
    ...(meta.orgPartner ? [["In Partnership With", meta.orgPartner] as [string, string]] : []),
    ...(seminar.date ? [["Date", formatDay(seminar.date)] as [string, string]] : []),
    ...(meta.venue ? [["Format", `Live Webinar · ${meta.venue}`] as [string, string]] : []),
  ];

  const vitrines = [
    {
      label: "Institution",
      title: meta.orgPrimary,
      detail: meta.orgPartner
        ? `Hosted in partnership with ${meta.orgPartner}.`
        : "Academic and executive technology management session.",
    },
    {
      label: "Focus",
      title: meta.topics.slice(0, 2).join(" & ") || "Executive Webinar",
      detail:
        meta.notes ??
        "Exploring institutional adoption of cloud infrastructure and applied artificial intelligence.",
    },
    {
      label: "Credential",
      title: seminar.link ? "Cryptographically Verified" : "Certificate on File",
      detail: meta.certificateId
        ? `ID: ${meta.certificateId}`
        : `Issued on ${formatDay(seminar.date)}.`,
    },
  ];

  return (
    <article
      id={seminar.id}
      onPointerMove={trackRoom}
      style={{ "--turn": mirrored ? -1 : 1 } as React.CSSProperties}
      className="exhibit-room relative isolate overflow-clip border-t border-rule scroll-mt-14 py-20 md:py-28"
    >
      <span aria-hidden className="draw-rule" style={{ top: 0 }} />
      <span aria-hidden className="exhibit-torch absolute inset-0 -z-10" />

      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 lg:items-end">
          <div
            className={cn(
              "reveal relative lg:col-span-8",
              mirrored && "lg:order-2"
            )}
          >
            <Spot />
            <div className="exhibit-approach">
              <button
                type="button"
                onClick={() => onInspect(seminar)}
                onPointerMove={tiltFrame}
                onPointerLeave={resetFrame}
                aria-label={`Inspect certificate for ${seminar.title}`}
                className="exhibit-art exhibit-frame group relative block w-full text-left p-2.5 md:p-5 border border-rule-strong bg-[var(--exhibit-mat)] hover:border-accent/60 cursor-zoom-in focus:outline-none focus-visible:border-accent"
              >
                <span className="exhibit-cover relative block aspect-[4/3] overflow-hidden bg-white cert-paper">
                  <img
                    src={seminar.image as string}
                    alt={`Certificate for ${seminar.title}`}
                    loading="lazy"
                    className="shot-img w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                  <span
                    aria-hidden
                    className="exhibit-curtain exhibit-curtain-left"
                  />
                  <span
                    aria-hidden
                    className="exhibit-curtain exhibit-curtain-right"
                  />
                </span>
                <span aria-hidden className="exhibit-glare absolute inset-0" />
              </button>
            </div>
          </div>

          <div className="reveal exhibit-float lg:col-span-4 min-w-0">
            <NumberPlaque index={index} total={total} />
            <RoomTitle
              seminar={seminar}
              onInspect={onInspect}
              className="mt-3 text-2xl md:text-3xl"
            />
            <dl className="mt-5 space-y-3 text-sm">
              {facts.map(([k, v], f) => (
                <div
                  key={k}
                  className="exhibit-line"
                  style={delay(afterTitle + f)}
                >
                  <dt className="font-mono text-xs text-slate-400">{k}</dt>
                  <dd className="mt-0.5 text-slate-200">{v}</dd>
                </div>
              ))}
            </dl>
            <RoomActions
              seminar={seminar}
              meta={meta}
              n={afterTitle + facts.length}
              copiedId={copiedId}
              onCopyId={onCopyId}
              onInspect={onInspect}
            />
          </div>
        </div>

        {/* Lit glass vitrines below the frame */}
        <ul className="reveal mt-10 md:mt-14 grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
          {vitrines.map((v, idx) => (
            <li
              key={v.label}
              className="exhibit-hang"
              style={delay(idx)}
            >
              <div className="vitrine exhibit-frame group relative flex h-full flex-col overflow-hidden border border-rule-strong bg-[var(--exhibit-mat)] p-5 hover:border-accent/60">
                <span aria-hidden className="vitrine-light" />
                <span aria-hidden className="vitrine-glass" />
                <span className="font-mono text-xs text-accent">
                  {String(idx + 1).padStart(2, "0")} · {v.label}
                </span>
                <span className="mt-4 text-base font-semibold leading-snug text-foreground">
                  {v.title}
                </span>
                <span className="mt-2 text-xs leading-relaxed text-slate-300 font-mono break-all">
                  {v.detail}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

/*
  2. The Circuit Lab Room (.room-circuit):
  A cyan engineering grid, expanding viewfinder corners, a glowing laser line that scans
  the certificate in top-to-bottom, and technical topic tokens that boot up with a digital flicker.
*/
function CircuitSeminarRoom({
  seminar,
  index,
  total,
  copiedId,
  onCopyId,
  onInspect,
}: SeminarRoomProps) {
  const meta = parseMeta(seminar);
  const afterTitle = 2 + Math.min(seminar.title.split(/\s+/).length, 8);

  return (
    <article
      id={seminar.id}
      onPointerMove={trackRoom}
      style={{ "--turn": 1 } as React.CSSProperties}
      className="exhibit-room room-circuit relative isolate overflow-clip border-t border-rule scroll-mt-14 py-20 md:py-28"
    >
      <span aria-hidden className="draw-rule" style={{ top: 0 }} />
      <span aria-hidden className="exhibit-torch absolute inset-0 -z-10" />

      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 lg:items-end">
          <div className="reveal relative lg:col-span-8">
            <Spot />
            <div className="exhibit-approach">
              <button
                type="button"
                onClick={() => onInspect(seminar)}
                onPointerMove={tiltFrame}
                onPointerLeave={resetFrame}
                aria-label={`Inspect certificate for ${seminar.title}`}
                className="exhibit-art circuit-frame group relative block w-full text-left cursor-zoom-in focus:outline-none"
              >
                <span
                  aria-hidden
                  className="circuit-corner circuit-corner-tl"
                />
                <span
                  aria-hidden
                  className="circuit-corner circuit-corner-tr"
                />
                <span
                  aria-hidden
                  className="circuit-corner circuit-corner-bl"
                />
                <span
                  aria-hidden
                  className="circuit-corner circuit-corner-br"
                />
                <span className="exhibit-cover circuit-reveal relative block aspect-[4/3] overflow-hidden border border-rule-strong bg-white cert-paper">
                  <img
                    src={seminar.image as string}
                    alt={`Certificate for ${seminar.title}`}
                    loading="lazy"
                    className="shot-img w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                </span>
                <span aria-hidden className="circuit-scan" />
                <span aria-hidden className="exhibit-glare absolute inset-0" />
              </button>
            </div>
          </div>

          <div className="reveal exhibit-float lg:col-span-4 min-w-0">
            <NumberPlaque index={index} total={total} />
            <RoomTitle
              seminar={seminar}
              onInspect={onInspect}
              className="mt-3 text-2xl md:text-3xl font-mono"
            />
            <p
              className="exhibit-line mt-4 text-sm text-slate-200"
              style={delay(afterTitle)}
            >
              {meta.orgPrimary}
            </p>
            <p
              className="exhibit-line mt-1 font-mono text-xs text-slate-400"
              style={delay(afterTitle + 1)}
            >
              {[formatDay(seminar.date), meta.venue && `via ${meta.venue}`]
                .filter(Boolean)
                .join(" · ")}
            </p>

            {meta.topics.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-1.5 font-mono text-xs text-slate-200">
                {meta.topics.map((topic, t) => (
                  <li
                    key={topic}
                    className="circuit-boot px-2.5 py-1 border border-rule-strong"
                    style={delay(afterTitle + 2 + t)}
                  >
                    {topic}
                  </li>
                ))}
              </ul>
            )}

            <RoomActions
              seminar={seminar}
              meta={meta}
              n={afterTitle + 5}
              copiedId={copiedId}
              onCopyId={onCopyId}
              onInspect={onInspect}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

/*
  3. The Architectural Poster & Vitrine Room (.room-case):
  When a seminar has no certificate scan on file, the typography itself becomes the piece:
  huge words rise out of the dark as you scroll, paired with a lit glass display case.
*/
function PosterSeminarRoom({
  seminar,
  index,
  total,
}: SeminarRoomProps) {
  const meta = parseMeta(seminar);
  const words = seminar.title.split(/\s+/);

  return (
    <article
      id={seminar.id}
      onPointerMove={trackRoom}
      style={{ "--turn": 0 } as React.CSSProperties}
      className="exhibit-room room-case relative isolate overflow-clip border-t border-rule scroll-mt-14 py-24 md:py-36"
    >
      <span aria-hidden className="draw-rule" style={{ top: 0 }} />
      <span aria-hidden className="exhibit-torch absolute inset-0 -z-10" />

      <div className="reveal max-w-6xl mx-auto px-5 md:px-8">
        <NumberPlaque index={index} total={total} />

        <h2 className="mt-6 text-5xl sm:text-7xl lg:text-8xl font-semibold leading-none tracking-tight">
          {words.map((word, w) => (
            <span key={w} className="poster-word inline-block mr-[0.22em]" style={delay(w)}>
              {word}
            </span>
          ))}
        </h2>

        <div className="mt-10 md:mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-7">
            <p
              className="exhibit-line text-lg text-slate-300 leading-relaxed text-pretty"
              style={delay(1)}
            >
              {meta.notes ??
                `Attended technical sessions organized by ${seminar.organization}.`}
            </p>
            {meta.topics.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1 font-mono text-sm text-accent">
                {meta.topics.map((topic, t) => (
                  <li key={topic} className="exhibit-line" style={delay(2 + t)}>
                    {topic}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="vitrine exhibit-frame relative overflow-hidden border border-rule-strong bg-[var(--exhibit-mat)] p-5 md:p-6">
              <span aria-hidden className="vitrine-light" />
              <span aria-hidden className="vitrine-glass" />
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="font-mono text-xs text-slate-400">Organizer</dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {seminar.organization}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-xs text-slate-400">Date</dt>
                  <dd className="mt-1 font-mono text-xs text-accent">
                    {formatDay(seminar.date)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

function SeminarExhibitRoom(props: SeminarRoomProps) {
  const { seminar } = props;
  if (!seminar.image) {
    return <PosterSeminarRoom {...props} />;
  }
  const isTechLab = /dict|cyber|human support/i.test(
    `${seminar.id} ${seminar.title} ${seminar.organization}`
  );
  if (isTechLab) {
    return <CircuitSeminarRoom {...props} />;
  }
  return <GallerySeminarRoom {...props} />;
}

export default function SeminarsClient({ seminars }: { seminars: Seminar[] }) {
  const [yearFilter, setYearFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loupeActive, setLoupeActive] = useState(false);
  const [loupePos, setLoupePos] = useState({
    x: 0,
    y: 0,
    px: 50,
    py: 50,
    inside: false,
  });

  const years = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of seminars) {
      const y = yearOf(s);
      counts.set(y, (counts.get(y) ?? 0) + 1);
    }
    return [
      { id: "ALL", label: "All", count: seminars.length },
      ...Array.from(counts.entries())
        .sort((a, b) => b[0].localeCompare(a[0]))
        .map(([id, count]) => ({ id, label: id, count })),
    ];
  }, [seminars]);

  const filteredSeminars = useMemo(
    () =>
      seminars.filter(
        (s) => yearFilter === "ALL" || yearOf(s) === yearFilter
      ),
    [seminars, yearFilter]
  );

  const stops = useMemo(
    () => filteredSeminars.map((s) => ({ id: s.id, title: s.title })),
    [filteredSeminars]
  );

  const inspectable = useMemo(
    () => filteredSeminars.filter((s) => Boolean(s.image)),
    [filteredSeminars]
  );

  const selectedIndex = useMemo(
    () => inspectable.findIndex((s) => s.id === selectedId),
    [inspectable, selectedId]
  );

  const selectedSeminar =
    selectedIndex >= 0 ? inspectable[selectedIndex] : null;
  const selectedMeta = useMemo(
    () => (selectedSeminar ? parseMeta(selectedSeminar) : null),
    [selectedSeminar]
  );

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  useEffect(() => {
    if (!selectedId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedId(null);
      } else if (e.key === "ArrowRight" && inspectable.length > 1) {
        const next = (selectedIndex + 1) % inspectable.length;
        setSelectedId(inspectable[next].id);
      } else if (e.key === "ArrowLeft" && inspectable.length > 1) {
        const prev =
          (selectedIndex - 1 + inspectable.length) % inspectable.length;
        setSelectedId(inspectable[prev].id);
      } else if (e.key.toLowerCase() === "l") {
        setLoupeActive((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId, selectedIndex, inspectable]);

  const handleLightboxMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!loupeActive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = Math.max(0, Math.min(100, (x / rect.width) * 100));
    const py = Math.max(0, Math.min(100, (y / rect.height) * 100));
    setLoupePos({ x, y, px, py, inside: true });
  };

  const verifiedCount = filteredSeminars.filter((s) => Boolean(s.link)).length;
  const certCount = filteredSeminars.filter((s) => Boolean(s.image)).length;
  const onViewSummary = [
    `${filteredSeminars.length} ${filteredSeminars.length === 1 ? "session" : "sessions"}`,
    certCount > 0 && `${certCount} framed`,
    verifiedCount > 0 && `${verifiedCount} verified`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="pb-12">
      <ExhibitRail rooms={stops} />

      {/* Exhibition entrance */}
      <div className="relative isolate overflow-clip pt-28 md:pt-36">
        <span
          aria-hidden
          className="exhibit-sweep absolute inset-y-0 left-0 w-full -z-10"
        />
        <header className="max-w-6xl mx-auto px-5 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-end">
          <div className="lg:col-span-7">
            <h1
              aria-label="Seminars"
              className="font-display text-4xl md:text-6xl leading-[1.02]"
            >
              <span aria-hidden className="word">
                {"Seminars".split("").map((letter, i) => (
                  <span
                    key={i}
                    className="word-in"
                    style={{ animationDelay: `${100 + i * 60}ms` }}
                  >
                    {letter}
                  </span>
                ))}
              </span>
            </h1>
            <p
              className="rise mt-6 text-lg text-slate-300 leading-relaxed text-pretty"
              style={{ animationDelay: "420ms" }}
            >
              Talks, workshops and technical webinars I&apos;ve attended to keep
              learning outside of day-to-day work — each hung in its own room.
            </p>
            {stops[0] && (
              <a
                href={`#${stops[0].id}`}
                className="rise group inline-flex items-center gap-3 mt-8 text-sm font-semibold text-foreground hover:text-accent transition-colors duration-300"
                style={{ animationDelay: "560ms" }}
              >
                Begin the tour{" "}
                <span aria-hidden className="exhibit-cue">
                  ↓
                </span>
              </a>
            )}
          </div>

          <nav aria-label="Seminars on view" className="lg:col-span-5">
            <p
              className="rise font-mono text-xs text-slate-400"
              style={{ animationDelay: "300ms" }}
            >
              On view · {onViewSummary}
            </p>
            <ol className="mt-3 border-t border-rule">
              {filteredSeminars.map((seminar, i) => (
                <li
                  key={seminar.id}
                  className="rise border-b border-rule"
                  style={{ animationDelay: `${380 + i * 80}ms` }}
                >
                  <a
                    href={`#${seminar.id}`}
                    className="group flex items-baseline justify-between gap-4 py-2.5 text-sm text-slate-300 hover:text-foreground transition-colors duration-300"
                  >
                    <span className="flex min-w-0 gap-4">
                      <span className="font-mono text-xs text-accent pt-0.5">
                        {i + 1}
                      </span>
                      <span className="min-w-0 truncate transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1.5">
                        {seminar.title}
                      </span>
                    </span>
                    <span className="font-mono text-xs text-slate-500 shrink-0">
                      {yearOf(seminar)}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </header>
      </div>

      {/* Year filter tabs */}
      {years.length > 2 && (
        <div className="max-w-6xl mx-auto px-5 md:px-8 mt-10">
          <div
            role="tablist"
            className="flex flex-wrap gap-x-6 gap-y-2 border-b border-rule pb-3"
          >
            {years.map((y) => (
              <button
                key={y.id}
                role="tab"
                aria-selected={yearFilter === y.id}
                onClick={() => setYearFilter(y.id)}
                className={cn(
                  "text-sm transition-colors cursor-pointer",
                  yearFilter === y.id
                    ? "text-foreground underline decoration-accent decoration-2 underline-offset-[10px]"
                    : "text-slate-500 hover:text-foreground"
                )}
              >
                {y.label}{" "}
                <span className="font-mono text-xs text-slate-500">
                  {y.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Exhibition rooms */}
      <div className="mt-12 md:mt-16">
        {filteredSeminars.map((seminar, i) => (
          <SeminarExhibitRoom
            key={seminar.id}
            seminar={seminar}
            index={i}
            total={filteredSeminars.length}
            copiedId={copiedId}
            onCopyId={handleCopyId}
            onInspect={(s) => setSelectedId(s.id)}
          />
        ))}
      </div>

      {/* Closing footer link */}
      <div className="relative border-t border-rule">
        <span aria-hidden className="draw-rule" style={{ top: 0 }} />
        <div className="reveal max-w-6xl mx-auto px-5 md:px-8 pt-14 md:pt-20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-lg text-slate-300">
            Looking for formal certifications and multi-course programs?
          </p>
          <Link
            href="/certificates"
            className="group/more text-sm font-semibold text-foreground hover:text-accent transition-colors duration-300"
          >
            View certificates{" "}
            <span
              aria-hidden
              className="inline-block transition-transform duration-300 group-hover/more:translate-x-1"
            >
              →
            </span>
          </Link>
        </div>
      </div>

      {/* Gallery lightbox with optional 2.5x precision loupe */}
      {selectedSeminar && selectedSeminar.image && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedSeminar.title}
          onClick={() => setSelectedId(null)}
          className="page-enter fixed inset-0 z-[70] flex flex-col items-center justify-between bg-background/95 p-5 md:p-10"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl flex items-center justify-between gap-4 font-mono text-xs text-slate-400"
          >
            <span>
              <span className="text-accent">No. {selectedIndex + 1}</span> of{" "}
              {inspectable.length} · {formatDay(selectedSeminar.date)}
            </span>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setLoupeActive((v) => !v)}
                className={cn(
                  "transition-colors cursor-pointer",
                  loupeActive
                    ? "text-accent underline decoration-accent underline-offset-4"
                    : "text-slate-400 hover:text-foreground"
                )}
              >
                {loupeActive ? "Loupe 2.5× on" : "Loupe 2.5×"}
              </button>
              <a
                href={selectedSeminar.image}
                download
                className="text-slate-400 hover:text-foreground transition-colors"
              >
                Download
              </a>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-foreground hover:text-accent transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center my-4 min-h-0 w-full">
            <div
              onClick={(e) => {
                e.stopPropagation();
                setLoupeActive((v) => !v);
              }}
              onMouseMove={handleLightboxMove}
              onMouseLeave={() =>
                setLoupePos((prev) => ({ ...prev, inside: false }))
              }
              title="Click to toggle 2.5× magnifying loupe"
              className={cn(
                "relative inline-block border border-rule-strong bg-white p-2 md:p-3 select-none",
                loupeActive ? "cursor-crosshair" : "cursor-zoom-in"
              )}
            >
              <img
                src={selectedSeminar.image}
                alt={`Certificate for ${selectedSeminar.title}`}
                draggable={false}
                className="block max-w-full max-h-[72vh] object-contain"
              />

              {loupeActive && loupePos.inside && (
                <div
                  aria-hidden
                  style={{
                    left: `${loupePos.x}px`,
                    top: `${loupePos.y}px`,
                    transform: "translate(-50%, -50%)",
                    backgroundImage: `url(${selectedSeminar.image})`,
                    backgroundSize: "250% 250%",
                    backgroundPosition: `${loupePos.px}% ${loupePos.py}%`,
                    backgroundRepeat: "no-repeat",
                  }}
                  className="pointer-events-none absolute z-20 h-44 w-44 border-2 border-accent bg-white shadow-[0_24px_48px_rgba(0,0,0,0.75)]"
                />
              )}
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl pt-4 border-t border-rule flex flex-wrap items-center justify-between gap-4 text-sm"
          >
            <button
              type="button"
              onClick={() => {
                const prev =
                  (selectedIndex - 1 + inspectable.length) % inspectable.length;
                setSelectedId(inspectable[prev].id);
              }}
              disabled={inspectable.length <= 1}
              className="text-slate-400 hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              ← Previous
            </button>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
              <span className="hidden sm:inline text-slate-400 truncate max-w-md">
                {selectedSeminar.title}
              </span>
              {selectedMeta?.certificateId && (
                <button
                  type="button"
                  onClick={() => handleCopyId(selectedMeta.certificateId!)}
                  className="font-mono text-xs text-slate-400 hover:text-accent transition-colors cursor-pointer"
                >
                  {copiedId === selectedMeta.certificateId
                    ? "Copied ID ✓"
                    : "Copy ID"}
                </button>
              )}
              {selectedSeminar.link && (
                <a
                  href={selectedSeminar.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ink-link"
                >
                  Verify ↗
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                const next = (selectedIndex + 1) % inspectable.length;
                setSelectedId(inspectable[next].id);
              }}
              disabled={inspectable.length <= 1}
              className="text-slate-400 hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
