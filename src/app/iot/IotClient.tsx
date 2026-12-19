"use client";

import { useState } from "react";
import Link from "next/link";
import RfidReader, {
  RfidFeature,
  type RfidFeatureKind,
} from "@/components/RfidReader";
import ColdStorage, { type ColdFeatureKind } from "@/components/ColdStorage";
import SolarMonitor from "@/components/SolarMonitor";
import WifiCardDemo, { type WifiFeatureKind } from "@/components/WifiCardDemo";
import { getProjectById } from "@/data/projects";
import { cn } from "@/lib/utils";

type SystemId = "rfid" | "cold" | "solar" | "wifi" | "all";
type RfidMode = "unified" | RfidFeatureKind;
type ColdMode = ColdFeatureKind;
type WifiMode = WifiFeatureKind;

type PipelineStage = {
  step: string;
  label: string;
  detail: string;
};

type SystemMeta = {
  id: Exclude<SystemId, "all">;
  code: string;
  projectId: string;
  shortTitle: string;
  fallbackTitle: string;
  fallbackDescription: string;
  categoryLabel: string;
  pipeline: PipelineStage[];
};

const SYSTEMS: SystemMeta[] = [
  {
    id: "rfid",
    code: "01",
    projectId: "rfid-access-control",
    shortTitle: "RFID Access Control",
    fallbackTitle: "Access Control System using RFID",
    fallbackDescription:
      "An access control system using 13.56 MHz RFID cards with remote web/mobile lock control and a single-switch emergency release for all doors.",
    categoryLabel: "Access Security · Multi-Door",
    pipeline: [
      { step: "01", label: "Sensor", detail: "13.56 MHz RFID Reader" },
      { step: "02", label: "Controller", detail: "Microcontroller & Relay Lock" },
      { step: "03", label: "Transport", detail: "Real-Time Command & Event Log" },
      { step: "04", label: "Interfaces", detail: "Web Dashboard · Mobile · E-Stop" },
    ],
  },
  {
    id: "cold",
    code: "02",
    projectId: "cold-storage-monitoring",
    shortTitle: "Cold Storage Monitoring",
    fallbackTitle: "Cold Storage Monitoring System",
    fallbackDescription:
      "Continuous temperature telemetry for insulated cold rooms with remote mobile visibility and instant floor leak alarm detection.",
    categoryLabel: "Thermal Telemetry · Leak Detection",
    pipeline: [
      { step: "01", label: "Probes", detail: "Thermal Sensor & Floor Leak Probe" },
      { step: "02", label: "Edge Node", detail: "1 Hz Local Sampling & Thresholds" },
      { step: "03", label: "Alerting", detail: "Over-Range & Leak Alarm Trigger" },
      { step: "04", label: "Monitoring", detail: "Live Mobile Feed & On-Site Beacon" },
    ],
  },
  {
    id: "solar",
    code: "03",
    projectId: "solar-monitoring",
    shortTitle: "Solar Monitoring",
    fallbackTitle: "Solar Monitoring System",
    fallbackDescription:
      "Real-time photovoltaic generation and daily energy harvest monitoring presented on a live web telemetry dashboard.",
    categoryLabel: "Energy Telemetry · PV Array",
    pipeline: [
      { step: "01", label: "Array", detail: "Photovoltaic Panels & DC Bus" },
      { step: "02", label: "Inverter", detail: "Power Metering & Conversion" },
      { step: "03", label: "Telemetry", detail: "kW Output & kWh Harvest Curve" },
      { step: "04", label: "Dashboard", detail: "Live Generation & Daily Progress" },
    ],
  },
  {
    id: "wifi",
    code: "04",
    projectId: "nfc-wifi-card",
    shortTitle: "NFC & QR Smart Card",
    fallbackTitle: "NFC & QR Smart Card (Wi-Fi & Calling Card)",
    fallbackDescription:
      "A programmable smart card with a printed QR code and embedded NFC/RFID chip for instant Wi-Fi provisioning and digital calling card sharing (save contact, website, and socials).",
    categoryLabel: "Contactless Card · Wi-Fi & vCard",
    pipeline: [
      { step: "01", label: "Card Media", detail: "Printed QR + 13.56 MHz NFC Chip" },
      { step: "02", label: "Payload", detail: "Wi-Fi NDEF / vCard 3.0 & URL" },
      { step: "03", label: "Device Read", detail: "Phone NFC Tap or Camera Scan" },
      { step: "04", label: "Action", detail: "Join Wi-Fi · Save Contact · Web" },
    ],
  },
];

const RFID_MODES: { id: RfidMode; label: string; hint: string }[] = [
  { id: "unified", label: "Full System", hint: "Drag cards to scanner + Web + Mobile" },
  { id: "card", label: "RFID Card", hint: "Drag registered or unknown cards onto the scanner" },
  { id: "website", label: "Web Dashboard", hint: "Remote browser lock control" },
  { id: "mobile", label: "Mobile App", hint: "Thumb-friendly mobile unlock" },
  { id: "emergency", label: "Emergency Release", hint: "Safety-covered all-door release" },
];

const COLD_MODES: { id: ColdMode; label: string; hint: string }[] = [
  { id: "both", label: "Full System", hint: "Temperature monitor + leak alarm" },
  { id: "monitor", label: "Temp Monitor", hint: "Door state & live sparkline" },
  { id: "leak", label: "Leak Alarm", hint: "Pipe drip & floor sensor siren" },
];

const WIFI_MODES: { id: WifiMode; label: string; hint: string }[] = [
  { id: "both", label: "Full System", hint: "Switch between Wi-Fi Card & Calling Card" },
  { id: "nfc", label: "Wi-Fi NFC Tap", hint: "Drag card onto NFC-enabled phone to join Wi-Fi" },
  { id: "calling-card", label: "Calling Card", hint: "Save contact (.vcf), visit website, call & socials" },
  { id: "qr", label: "QR Code Scan", hint: "Camera viewfinder fallback without NFC" },
];

function PipelineStrip({ stages }: { stages: PipelineStage[] }) {
  return (
    <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-rule bg-surface/50 divide-y sm:divide-y-0 sm:divide-x divide-rule">
      {stages.map((stage) => (
        <li key={stage.step} className="px-4 py-3">
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
            <span className="text-accent">{stage.step}</span> · {stage.label}
          </p>
          <p className="mt-1 text-xs font-medium text-foreground">
            {stage.detail}
          </p>
        </li>
      ))}
    </ol>
  );
}

function SystemHeader({
  meta,
  modeControls,
}: {
  meta: SystemMeta;
  modeControls?: React.ReactNode;
}) {
  const project = getProjectById(meta.projectId);
  const title = project?.title ?? meta.fallbackTitle;
  const description = project?.description ?? meta.fallbackDescription;
  const tags = (project?.tags ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end">
        <div className="lg:col-span-6">
          <p className="font-mono text-xs text-slate-400">
            <span className="text-accent">SYS {meta.code}</span> ·{" "}
            {meta.categoryLabel}
          </p>
          <h2 className="mt-2 font-display text-2xl md:text-4xl leading-tight text-foreground">
            {title}
          </h2>
        </div>
        <div className="lg:col-span-6">
          <p className="text-sm md:text-base text-slate-300 leading-relaxed text-pretty">
            {description}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            {tags.length > 0 && (
              <ul className="flex flex-wrap gap-1.5 font-mono text-[11px] text-slate-400">
                {tags.map((tag) => (
                  <li
                    key={tag}
                    className="border border-rule bg-surface/60 px-2 py-0.5 rounded-none"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            )}
            <Link
              href={`/projects/${meta.projectId}`}
              className="font-mono text-xs text-accent hover:text-foreground transition-colors"
            >
              Case study →
            </Link>
          </div>
        </div>
      </div>

      <PipelineStrip stages={meta.pipeline} />

      {modeControls}
    </div>
  );
}

export default function IotClient() {
  const [activeSystem, setActiveSystem] = useState<SystemId>("all");
  const [rfidMode, setRfidMode] = useState<RfidMode>("unified");
  const [coldMode, setColdMode] = useState<ColdMode>("both");
  const [wifiMode, setWifiMode] = useState<WifiMode>("both");

  const totalModules = SYSTEMS.reduce(
    (sum, s) => sum + (getProjectById(s.projectId)?.modules.length ?? 0),
    0
  );

  const rfidMeta = SYSTEMS[0];
  const coldMeta = SYSTEMS[1];
  const solarMeta = SYSTEMS[2];
  const wifiMeta = SYSTEMS[3];

  const tabs: { id: SystemId; code: string; label: string }[] = [
    { id: "all", code: "ALL", label: "All Systems" },
    { id: "rfid", code: "01", label: "RFID Access Control" },
    { id: "cold", code: "02", label: "Cold Storage" },
    { id: "solar", code: "03", label: "Solar Monitoring" },
    { id: "wifi", code: "04", label: "NFC & QR Smart Card" },
  ];

  const rfidModeBar = (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-b border-rule py-3">
      <div
        role="tablist"
        aria-label="RFID demo mode"
        className="flex flex-wrap gap-2"
      >
        {RFID_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={rfidMode === m.id}
            onClick={() => setRfidMode(m.id)}
            className={cn(
              "px-3 py-1.5 font-mono text-xs border rounded-none transition-colors cursor-pointer",
              rfidMode === m.id
                ? "border-accent bg-accent/15 text-foreground"
                : "border-rule bg-surface/40 text-slate-400 hover:border-rule-strong hover:text-foreground"
            )}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="font-mono text-[11px] text-slate-500">
        {RFID_MODES.find((m) => m.id === rfidMode)?.hint}
      </p>
    </div>
  );

  const coldModeBar = (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-b border-rule py-3">
      <div
        role="tablist"
        aria-label="Cold storage demo mode"
        className="flex flex-wrap gap-2"
      >
        {COLD_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={coldMode === m.id}
            onClick={() => setColdMode(m.id)}
            className={cn(
              "px-3 py-1.5 font-mono text-xs border rounded-none transition-colors cursor-pointer",
              coldMode === m.id
                ? "border-accent bg-accent/15 text-foreground"
                : "border-rule bg-surface/40 text-slate-400 hover:border-rule-strong hover:text-foreground"
            )}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="font-mono text-[11px] text-slate-500">
        {COLD_MODES.find((m) => m.id === coldMode)?.hint}
      </p>
    </div>
  );

  const wifiModeBar = (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-b border-rule py-3">
      <div
        role="tablist"
        aria-label="Wi-Fi card demo mode"
        className="flex flex-wrap gap-2"
      >
        {WIFI_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={wifiMode === m.id}
            onClick={() => setWifiMode(m.id)}
            className={cn(
              "px-3 py-1.5 font-mono text-xs border rounded-none transition-colors cursor-pointer",
              wifiMode === m.id
                ? "border-accent bg-accent/15 text-foreground"
                : "border-rule bg-surface/40 text-slate-400 hover:border-rule-strong hover:text-foreground"
            )}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="font-mono text-[11px] text-slate-500">
        {WIFI_MODES.find((m) => m.id === wifiMode)?.hint}
      </p>
    </div>
  );

  return (
    <div className="room-rfid pt-28 md:pt-36 pb-12">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        {/* Page Header */}
        <header className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-slate-400">
            <span className="text-accent uppercase tracking-wider">
              Hardware &amp; Embedded Systems · Interactive Lab
            </span>
            <span className="inline-flex items-center gap-1.5 border border-accent/70 bg-accent/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-accent rounded-none">
              <span className="relative h-1.5 w-1.5 bg-accent pulse" />
              {SYSTEMS.length} Live Simulators
            </span>
          </div>

          <h1 className="mt-4 font-display text-4xl md:text-6xl leading-[1.02] text-foreground">
            IoT Systems Demo
          </h1>

          <p className="mt-6 text-lg text-slate-300 leading-relaxed text-pretty">
            Interactive browser simulations of the hardware and telemetry systems
            I&apos;ve built. Tap RFID cards, trigger an emergency door release,
            monitor cold storage drift and pipe leaks, scrub through a solar
            generation cycle, or connect to Wi-Fi with an NFC &amp; QR smart card.
          </p>
        </header>

        {/* Summary Metrics Strip */}
        <dl className="mt-10 grid grid-cols-2 sm:grid-cols-4 border border-rule-strong bg-[var(--exhibit-mat)] divide-y sm:divide-y-0 sm:divide-x divide-rule">
          <div className="p-4 md:p-5">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              IoT Systems
            </dt>
            <dd className="mt-1 font-display text-2xl text-accent">
              {SYSTEMS.length}{" "}
              <span className="font-mono text-xs text-slate-500">
                Interactive
              </span>
            </dd>
          </div>
          <div className="p-4 md:p-5">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Feature Demos
            </dt>
            <dd className="mt-1 font-display text-2xl text-foreground">
              {totalModules}{" "}
              <span className="font-mono text-xs text-slate-500">
                Modules
              </span>
            </dd>
          </div>
          <div className="p-4 md:p-5">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Control Surfaces
            </dt>
            <dd className="mt-1 font-display text-2xl text-foreground">
              3{" "}
              <span className="font-mono text-xs text-slate-500">
                Edge · Web · App
              </span>
            </dd>
          </div>
          <div className="p-4 md:p-5">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Runtime
            </dt>
            <dd className="mt-1 font-display text-2xl text-foreground">
              Live{" "}
              <span className="font-mono text-xs text-slate-500">
                Client Sim
              </span>
            </dd>
          </div>
        </dl>

        {/* System Switcher Bar */}
        <div className="mt-10 border border-rule-strong bg-[var(--exhibit-mat)]">
          <div
            role="tablist"
            aria-label="Select IoT system demo"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-rule"
          >
            {tabs.map((tab) => {
              const selected = activeSystem === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveSystem(tab.id)}
                  className={cn(
                    "group relative flex items-center justify-between gap-2 px-4 py-3.5 text-left transition-colors rounded-none cursor-pointer",
                    selected
                      ? "bg-accent/12 text-foreground"
                      : "text-slate-400 hover:bg-surface-hover hover:text-foreground"
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={cn(
                        "font-mono text-[11px] shrink-0",
                        selected ? "text-accent" : "text-slate-500"
                      )}
                    >
                      {tab.code}
                    </span>
                    <span className="text-sm font-medium truncate">
                      {tab.label}
                    </span>
                  </span>
                  {selected && (
                    <span
                      aria-hidden
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-accent"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Demo Workbench */}
        <div className="mt-8 space-y-12">
          {(activeSystem === "rfid" || activeSystem === "all") && (
            <section
              aria-label="RFID Access Control Demo"
              className="border border-rule-strong bg-[var(--exhibit-mat)] p-5 sm:p-8 space-y-8"
            >
              <SystemHeader meta={rfidMeta} modeControls={rfidModeBar} />
              <div>
                {rfidMode === "unified" ? (
                  <RfidReader />
                ) : (
                  <RfidFeature kind={rfidMode} />
                )}
              </div>
            </section>
          )}

          {(activeSystem === "cold" || activeSystem === "all") && (
            <section
              aria-label="Cold Storage Monitoring Demo"
              className="border border-rule-strong bg-[var(--exhibit-mat)] p-5 sm:p-8 space-y-8"
            >
              <SystemHeader meta={coldMeta} modeControls={coldModeBar} />
              <div>
                <ColdStorage kind={coldMode} />
              </div>
            </section>
          )}

          {(activeSystem === "solar" || activeSystem === "all") && (
            <section
              aria-label="Solar Monitoring Demo"
              className="border border-rule-strong bg-[var(--exhibit-mat)] p-5 sm:p-8 space-y-8"
            >
              <SystemHeader meta={solarMeta} />
              <div>
                <SolarMonitor />
              </div>
            </section>
          )}

          {(activeSystem === "wifi" || activeSystem === "all") && (
            <section
              aria-label="NFC and QR Smart Wi-Fi Card Demo"
              className="border border-rule-strong bg-[var(--exhibit-mat)] p-5 sm:p-8 space-y-8"
            >
              <SystemHeader meta={wifiMeta} modeControls={wifiModeBar} />
              <div>
                <WifiCardDemo kind={wifiMode} />
              </div>
            </section>
          )}
        </div>

        {/* Bottom CTA */}
        <div className="mt-16 border-t border-rule pt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-base md:text-lg text-slate-300">
            Need a custom IoT, hardware-integrated, or telemetry system built?
          </p>
          <div className="flex flex-wrap items-center gap-6 text-sm font-semibold">
            <Link
              href="/contact"
              className="group/more text-foreground hover:text-accent transition-colors"
            >
              Get in touch{" "}
              <span
                aria-hidden
                className="inline-block transition-transform duration-300 group-hover/more:translate-x-1"
              >
                →
              </span>
            </Link>
            <Link
              href="/projects"
              className="font-mono text-xs font-normal text-slate-400 hover:text-accent transition-colors"
            >
              All projects →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
