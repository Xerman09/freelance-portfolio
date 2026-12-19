"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

// Interactive simulation of a 5 kW hybrid solar monitoring system with per-panel tracking,
// live power flow topology, cumulative collection ledger + CSV export, and pop-out web portal.
const PANEL_COUNT = 3;
const PANEL_PEAK_KW = 5 / PANEL_COUNT;
const PEAK_KW = 5;
const SUNRISE = 6;
const SUNSET = 18;
const PLAY_STEP = 0.1;
const PLAY_MS = 80;
const RATE_PHP_PER_KWH = 12;
const CO2_KG_PER_KWH = 0.7;

type WeatherId = "clear" | "partly" | "overcast";
type LoadId = "low" | "normal" | "peak";
type PortalTab = "overview" | "panels" | "collection";

const WEATHERS: { id: WeatherId; label: string; factor: number; cloudOpacity: number }[] = [
  { id: "clear", label: "Clear", factor: 1.0, cloudOpacity: 0 },
  { id: "partly", label: "Partly Cloudy", factor: 0.68, cloudOpacity: 0.55 },
  { id: "overcast", label: "Overcast", factor: 0.28, cloudOpacity: 0.92 },
];

const LOADS: { id: LoadId; label: string; kw: number }[] = [
  { id: "low", label: "Low · 0.8 kW", kw: 0.8 },
  { id: "normal", label: "Normal · 1.8 kW", kw: 1.8 },
  { id: "peak", label: "Peak AC · 3.4 kW", kw: 3.4 },
];

const PANELS = [
  { id: "PV-01", name: "Panel 01 · East", tilt: "15° SE", eff: 1.02 },
  { id: "PV-02", name: "Panel 02 · Center", tilt: "15° S", eff: 1.0 },
  { id: "PV-03", name: "Panel 03 · West", tilt: "15° SW", eff: 0.98 },
];

const PAST_DAYS = [
  { day: "Mon", kwh: 31.4 },
  { day: "Tue", kwh: 28.9 },
  { day: "Wed", kwh: 34.2 },
  { day: "Thu", kwh: 22.6 },
  { day: "Fri", kwh: 33.8 },
  { day: "Sat", kwh: 30.5 },
];
const PAST_MONTH_BASE_KWH = 742.4;
const LIFETIME_BASE_KWH = 4820.0;

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const daylight = (h: number) =>
  h > SUNRISE && h < SUNSET ? Math.sin((Math.PI * (h - SUNRISE)) / (SUNSET - SUNRISE)) : 0;
const clearOutputAt = (h: number) => PEAK_KW * Math.pow(daylight(h), 1.2);
const outputAt = (h: number, factor: number) => clearOutputAt(h) * factor;

function harvestUntil(h: number, factor: number) {
  let total = 0;
  const step = 0.05;
  for (let t = SUNRISE; t < Math.min(h, SUNSET); t += step) {
    total += outputAt(t + step / 2, factor) * step;
  }
  return total;
}
const CLEAR_DAY_TOTAL = harvestUntil(24, 1);

const clock = (h: number) => {
  const mins = Math.round((h % 24) * 60);
  const hh = Math.floor(mins / 60) % 24;
  const mm = mins % 60;
  const suffix = hh < 12 ? "AM" : "PM";
  return `${hh % 12 === 0 ? 12 : hh % 12}:${String(mm).padStart(2, "0")} ${suffix}`;
};

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB =>
  [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;
const css = (c: RGB) => `rgb(${c[0]} ${c[1]} ${c[2]})`;

function skyAt(h: number, cloudOpacity: number) {
  const glow =
    h > SUNRISE - 0.7 && h < SUNSET + 0.7
      ? Math.sin((Math.PI * (h - SUNRISE + 0.7)) / (SUNSET - SUNRISE + 1.4))
      : 0;
  const s = clamp(glow * 1.6);
  let top = mix([8, 12, 28], [62, 132, 202], s);
  let bottom = mix([20, 26, 52], [172, 212, 240], s);
  if (glow > 0 && glow < 0.45) {
    bottom = mix(bottom, [240, 150, 90], (1 - glow / 0.45) * 0.75 * (1 - cloudOpacity * 0.6));
  }
  if (cloudOpacity > 0) {
    const greyTop = mix([18, 22, 32], [86, 98, 114], s);
    const greyBot = mix([28, 34, 46], [134, 146, 160], s);
    top = mix(top, greyTop, cloudOpacity * 0.75);
    bottom = mix(bottom, greyBot, cloudOpacity * 0.75);
  }
  return { top: css(top), bottom: css(bottom), night: 1 - s };
}

const STARS = [
  [40, 30], [92, 62], [150, 22], [210, 48], [260, 18], [318, 40],
  [362, 70], [120, 100], [290, 96], [70, 120], [340, 120], [190, 84],
];

function downloadCollectionCsv(
  weekDays: { day: string; kwh: number }[],
  panelStats: { id: string; name: string; panelKw: number; panelKwh: number; isShaded: boolean }[]
) {
  const rows = [
    ["Section", "Label", "Power (kW)", "Energy (kWh)", "Est Savings (PHP)", "Status"],
    ...weekDays.map((d) => [
      "Daily Collection",
      d.day,
      "-",
      d.kwh.toFixed(2),
      Math.round(d.kwh * RATE_PHP_PER_KWH).toString(),
      d.day === "Today" ? "Live" : "Logged",
    ]),
    ...panelStats.map((p) => [
      "Panel Telemetry",
      `${p.id} ${p.name}`,
      p.panelKw.toFixed(2),
      p.panelKwh.toFixed(2),
      Math.round(p.panelKwh * RATE_PHP_PER_KWH).toString(),
      p.isShaded ? "Shaded" : "Optimal",
    ]),
  ];
  const csv = rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "solar-collection-report.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function Scene({
  hour,
  weather,
  loadKw,
  shaded,
  effectiveFactor,
  onToggleShade,
}: {
  hour: number;
  weather: (typeof WEATHERS)[number];
  loadKw: number;
  shaded: boolean[];
  effectiveFactor: number;
  onToggleShade: (index: number) => void;
}) {
  const sky = skyAt(hour, weather.cloudOpacity);
  const d = daylight(hour);
  const kw = outputAt(hour, effectiveFactor);
  const power = kw / PEAK_KW;
  const sunUp = hour > SUNRISE - 0.3 && hour < SUNSET + 0.3;
  const arc = (p: number) => ({ x: 30 + p * 340, y: 215 - Math.sin(Math.PI * clamp(p)) * 165 });
  const sun = arc((hour - SUNRISE) / (SUNSET - SUNRISE));
  const moon = arc(((hour - SUNSET + 24) % 24) / (24 - (SUNSET - SUNRISE)));
  const exporting = kw >= loadKw;

  return (
    <div className="solar-scene relative overflow-hidden border border-rule-strong" data-generating={power > 0.01 ? "" : undefined}>
      <svg
        viewBox="0 0 400 300"
        className="block w-full h-auto"
        role="img"
        aria-label={`Solar array at ${clock(hour)} under ${weather.label} sky, producing ${kw.toFixed(2)} kilowatts`}
      >
        <defs>
          <linearGradient id="solar-sky" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={sky.top} />
            <stop offset="1" stopColor={sky.bottom} />
          </linearGradient>
          <linearGradient id="solar-cell" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#1d3557" />
            <stop offset="1" stopColor="#0b1a2e" />
          </linearGradient>
          <radialGradient id="solar-sun">
            <stop offset="0" stopColor="#fff6c8" />
            <stop offset="0.45" stopColor="#ffd34d" />
            <stop offset="1" stopColor="#ffd34d" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="400" height="300" fill="url(#solar-sky)" />
        <g opacity={sky.night * (1 - weather.cloudOpacity * 0.85)}>
          {STARS.map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={i % 3 === 0 ? 1.4 : 0.9}
              fill="#e8eefc"
              className="solar-star"
              style={{ animationDelay: `${(i % 5) * 0.5}s` }}
            />
          ))}
        </g>

        {sunUp ? (
          <g opacity={1 - weather.cloudOpacity * 0.55}>
            <circle cx={sun.x} cy={sun.y} r={34} fill="url(#solar-sun)" opacity={0.5 + d * 0.5} />
            <circle cx={sun.x} cy={sun.y} r={13} fill="#ffe27a" />
          </g>
        ) : (
          <g opacity={1 - weather.cloudOpacity * 0.7}>
            <circle cx={moon.x} cy={moon.y} r={11} fill="#e6e9f2" />
            <circle cx={moon.x + 5} cy={moon.y - 3} r={10} fill={sky.top} />
          </g>
        )}

        {weather.cloudOpacity > 0 && (
          <g opacity={weather.cloudOpacity * (0.4 + (1 - sky.night) * 0.6)} className="solar-cloud">
            <path d="M 55 86 Q 70 64 96 72 Q 112 56 138 68 Q 158 68 162 86 Z" fill="#d8e2ec" />
            <path d="M 220 68 Q 238 48 266 56 Q 288 42 314 58 Q 332 60 336 74 L 216 74 Z" fill="#cbd5e1" />
            {weather.id === "overcast" && (
              <path d="M 110 116 Q 140 94 185 102 Q 218 86 256 102 Q 288 96 306 116 Z" fill="#94a3b8" opacity="0.85" />
            )}
          </g>
        )}

        <rect y="232" width="400" height="68" fill={css(mix([14, 16, 20], [52, 64, 44], 1 - sky.night))} />
        <rect y="232" width="400" height="2" fill="rgb(0 0 0 / 0.35)" />

        {/* Three interactive PV panels on stands (click any panel to toggle shade) */}
        {[34, 124, 214].map((x, idx) => {
          const isShaded = shaded[idx];
          const panelPower = isShaded ? power * 0.35 : power;
          return (
            <g key={x} onClick={() => onToggleShade(idx)} className="cursor-pointer">
              <title>{`${PANELS[idx].name} — Click to ${isShaded ? "clear shade" : "simulate shade"}`}</title>
              <line x1={x + 40} y1={226} x2={x + 40} y2={250} stroke="#555c66" strokeWidth="3" />
              <line x1={x + 18} y1={236} x2={x + 18} y2={250} stroke="#555c66" strokeWidth="3" />
              <polygon
                points={`${x},${232} ${x + 76},${232} ${x + 66},${190} ${x + 10},${190}`}
                fill="url(#solar-cell)"
                stroke={isShaded ? "#f59e0b" : "#8a939c"}
                strokeWidth="1.5"
              />
              {[1, 2, 3].map((r) => (
                <line
                  key={r}
                  x1={x + 10 - (r * 10) / 4}
                  y1={190 + r * 10.5}
                  x2={x + 66 + (r * 10) / 4}
                  y2={190 + r * 10.5}
                  stroke="#3c5a80"
                  strokeWidth="0.8"
                />
              ))}
              {[1, 2, 3].map((c) => (
                <line
                  key={c}
                  x1={x + 10 + c * 14}
                  y1={190}
                  x2={x + c * 19}
                  y2={232}
                  stroke="#3c5a80"
                  strokeWidth="0.8"
                />
              ))}
              <polygon
                points={`${x},${232} ${x + 76},${232} ${x + 66},${190} ${x + 10},${190}`}
                fill={isShaded ? "#000000" : "#bfe3ff"}
                opacity={isShaded ? 0.5 : panelPower * 0.22}
              />
              <text
                x={x + 38}
                y={264}
                textAnchor="middle"
                fontFamily="var(--font-mono, monospace)"
                fontSize="8"
                fill={isShaded ? "#fbbf24" : "#cbd5e1"}
              >
                {PANELS[idx].id}
              </text>
            </g>
          );
        })}

        {/* Cable from array to hybrid inverter */}
        <path d="M 290 240 L 328 240 L 328 222" fill="none" stroke="#3a3f47" strokeWidth="3" />
        <path
          d="M 290 240 L 328 240 L 328 222"
          fill="none"
          stroke={exporting ? "#4ade80" : "var(--accent)"}
          strokeWidth="2"
          strokeDasharray="4 6"
          className="solar-flow"
          opacity={power > 0.01 ? 1 : 0}
          style={{ animationDuration: `${Math.max(0.45, 1.6 - power)}s` }}
        />

        {/* Hybrid Inverter Unit */}
        <rect x="308" y="172" width="66" height="50" fill="#17171b" stroke="#2c2c33" />
        <rect x="314" y="179" width="54" height="22" fill="#07141c" />
        <text
          x="341"
          y="194"
          textAnchor="middle"
          fontFamily="var(--font-mono, monospace)"
          fontSize="9.5"
          fill={power > 0.01 ? "#8fd8ff" : "#4b5563"}
        >
          {kw.toFixed(2)} kW
        </text>
        <circle cx="320" cy="212" r="2.5" fill={power > 0.01 ? "#4ade80" : "#4b5563"} />
        <text x="366" y="215" textAnchor="end" fontFamily="var(--font-mono, monospace)" fontSize="6.5" fill="#94a3b8">
          {exporting ? "EXPORT" : "GRID"}
        </text>
      </svg>

      {/* Top HUD Overlays */}
      <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-2 pointer-events-none">
        <p className="font-mono text-[11px] text-white/90 bg-black/55 border border-white/15 px-2 py-0.5">
          {clock(hour)}
        </p>
        <p className="font-mono text-[10px] uppercase tracking-wider text-white/85 bg-black/55 border border-white/15 px-2 py-0.5">
          {weather.label} · {Math.round(effectiveFactor * 100)}% Array
        </p>
      </div>
    </div>
  );
}

// Live directional power flow topology bar: PV -> Inverter -> Home / Grid+Battery
function PowerFlowDiagram({
  kw,
  loadKw,
  batterySoc,
}: {
  kw: number;
  loadKw: number;
  batterySoc: number;
}) {
  const netKw = kw - loadKw;
  const generating = kw > 0.01;
  const exporting = netKw >= 0;

  return (
    <div className="border-b border-rule bg-background/50 px-3 py-2.5">
      <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1.5 font-mono text-[9px]">
        <div className="border border-rule bg-surface/80 px-2 py-1.5">
          <p className="text-[8px] uppercase text-slate-500">PV Array</p>
          <p className={cn("mt-0.5 font-semibold tabular-nums", generating ? "text-accent" : "text-slate-500")}>
            {kw.toFixed(2)} kW
          </p>
        </div>

        <span className={cn("text-xs", generating ? "text-accent" : "text-slate-600")} aria-hidden>
          →
        </span>

        <div className="border border-rule-strong bg-surface px-2 py-1.5 text-center">
          <p className="text-[8px] uppercase text-slate-500">Home Load</p>
          <p className="mt-0.5 font-semibold tabular-nums text-foreground">{loadKw.toFixed(1)} kW</p>
        </div>

        <span
          className={cn("text-xs", exporting ? "text-[var(--rfid-ok)]" : "text-amber-400")}
          aria-hidden
        >
          {exporting ? "→" : "←"}
        </span>

        <div className="border border-rule bg-surface/80 px-2 py-1.5 text-right">
          <p className="text-[8px] uppercase text-slate-500">
            {exporting ? "Batt / Grid" : "Grid Draw"}
          </p>
          <p
            className={cn(
              "mt-0.5 font-semibold tabular-nums",
              exporting ? "text-[var(--rfid-ok)]" : "text-amber-400"
            )}
          >
            {exporting ? `+${netKw.toFixed(2)}` : `${netKw.toFixed(2)}`} kW
          </p>
          <p className="text-[8px] text-slate-500">SoC {batterySoc}%</p>
        </div>
      </div>
    </div>
  );
}

function Chart({ hour, factor, loadKw }: { hour: number; factor: number; loadKw: number }) {
  const W = 260;
  const H = 76;
  const x = (h: number) => (h / 24) * W;
  const y = (kw: number) => H - (kw / PEAK_KW) * (H - 8);

  const clearPts: string[] = [];
  const actualPts: string[] = [];
  for (let h = 0; h <= 24; h += 0.25) {
    clearPts.push(`${x(h).toFixed(1)},${y(clearOutputAt(h)).toFixed(1)}`);
    actualPts.push(`${x(h).toFixed(1)},${y(outputAt(h, factor)).toFixed(1)}`);
  }

  const done: string[] = [];
  for (let h = 0; h <= hour; h += 0.25) {
    done.push(`${x(h).toFixed(1)},${y(outputAt(h, factor)).toFixed(1)}`);
  }
  done.push(`${x(hour).toFixed(1)},${y(outputAt(hour, factor)).toFixed(1)}`);
  const area = `M 0,${H} L ${done.join(" L ")} L ${x(hour).toFixed(1)},${H} Z`;
  const loadY = y(loadKw);

  return (
    <svg viewBox={`0 0 ${W} ${H + 16}`} className="w-full h-auto" aria-hidden>
      <polyline points={clearPts.join(" ")} fill="none" className="solar-chart-day" opacity="0.55" />
      <polyline points={actualPts.join(" ")} fill="none" className="solar-chart-day" />
      <path d={area} className="solar-chart-area" />
      <line x1={0} x2={W} y1={loadY} y2={loadY} className="solar-chart-load" />
      <text x={W - 2} y={Math.max(9, loadY - 3)} textAnchor="end" className="solar-chart-label" fill="#f87171">
        LOAD {loadKw.toFixed(1)}kW
      </text>
      <line x1={x(hour)} x2={x(hour)} y1={0} y2={H} className="solar-chart-now" />
      <circle cx={x(hour)} cy={y(outputAt(hour, factor))} r="3" className="solar-chart-dot" />
      {[0, 6, 12, 18, 24].map((h) => (
        <text key={h} x={clamp(x(h), 8, W - 8)} y={H + 13} textAnchor="middle" className="solar-chart-label">
          {h === 24 ? "24h" : `${String(h).padStart(2, "0")}h`}
        </text>
      ))}
    </svg>
  );
}

type PortalProps = {
  hour: number;
  weather: (typeof WEATHERS)[number];
  loadKw: number;
  shaded: boolean[];
  effectiveFactor: number;
  tab: PortalTab;
  setTab: (t: PortalTab) => void;
  onToggleShade: (index: number) => void;
  onClearAllShade: () => void;
  floating?: boolean;
  onToggleFloat?: () => void;
  onDragStart?: (e: React.PointerEvent<HTMLDivElement>) => void;
};

function SolarPortal({
  hour,
  weather,
  loadKw,
  shaded,
  effectiveFactor,
  tab,
  setTab,
  onToggleShade,
  onClearAllShade,
  floating = false,
  onToggleFloat,
  onDragStart,
}: PortalProps) {
  const [exported, setExported] = useState(false);

  const kw = outputAt(hour, effectiveFactor);
  const harvested = harvestUntil(hour, effectiveFactor);
  const dayCap = harvestUntil(24, effectiveFactor);
  const netKw = kw - loadKw;
  const generating = kw > 0.01;
  const exporting = netKw >= 0;
  const status = generating ? (exporting ? "Exporting" : "Grid Assist") : "Standby";

  const dcVoltage = generating ? Math.round(310 + (kw / PEAK_KW) * 85) : 0;
  const inverterTemp = Math.round(28 + (kw / PEAK_KW) * 21);
  const savingsPhp = Math.round(harvested * RATE_PHP_PER_KWH);
  const co2Saved = (harvested * CO2_KG_PER_KWH).toFixed(1);
  const batterySoc = Math.min(100, Math.max(22, Math.round(28 + (harvested / CLEAR_DAY_TOTAL) * 72)));

  const panelStats = PANELS.map((p, idx) => {
    const shadeFactor = shaded[idx] ? 0.35 : 1;
    const panelKw = (clearOutputAt(hour) / PANEL_COUNT) * weather.factor * p.eff * shadeFactor;
    const panelKwh = (harvestUntil(hour, weather.factor) / PANEL_COUNT) * p.eff * shadeFactor;
    const pct = Math.round((panelKw / PANEL_PEAK_KW) * 100);
    const v = panelKw > 0.01 ? Math.round(36 + (panelKw / PANEL_PEAK_KW) * 8) : 0;
    const a = v > 0 ? ((panelKw * 1000) / v).toFixed(1) : "0.0";
    const tempC = Math.round(27 + (panelKw / PANEL_PEAK_KW) * 26);
    return { ...p, idx, isShaded: shaded[idx], panelKw, panelKwh, pct, v, a, tempC };
  });

  const shadedCount = shaded.filter(Boolean).length;
  const weekDays = [...PAST_DAYS, { day: "Today", kwh: harvested }];
  const weekTotal = weekDays.reduce((s, d) => s + d.kwh, 0);
  const monthTotal = PAST_MONTH_BASE_KWH + harvested;
  const lifetimeMwh = (LIFETIME_BASE_KWH + harvested) / 1000;
  const maxBar = Math.max(36, ...weekDays.map((d) => d.kwh));

  const pathLabel =
    tab === "overview"
      ? "https://solar.local/dashboard"
      : tab === "panels"
        ? "https://solar.local/panels"
        : "https://solar.local/collection";

  const handleExport = () => {
    downloadCollectionCsv(weekDays, panelStats);
    setExported(true);
    window.setTimeout(() => setExported(false), 2000);
  };

  return (
    <div
      className={cn(
        "border border-rule-strong bg-surface overflow-hidden",
        floating && "shadow-[0_28px_60px_-16px_rgb(0_0_0_/_0.88)]"
      )}
    >
      {/* Browser Address Chrome */}
      <div
        onPointerDown={onDragStart}
        className={cn(
          "rfid-remote-bar justify-between gap-2 select-none",
          onDragStart && "cursor-grab active:cursor-grabbing"
        )}
      >
        <span className="rfid-remote-dots shrink-0"><span /><span /><span /></span>
        <span className="rfid-remote-url">{pathLabel}</span>
        <span
          className={cn(
            "hidden sm:flex shrink-0 items-center gap-1 font-mono text-[9px] uppercase tracking-wider",
            generating ? "text-[var(--rfid-ok)]" : "text-slate-400"
          )}
        >
          <span className={cn("inline-block w-1.5 h-1.5", generating ? "bg-[var(--rfid-ok)]" : "bg-slate-500")} />
          {status}
        </span>
        {onToggleFloat && (
          <button
            type="button"
            onClick={onToggleFloat}
            aria-label={floating ? "Dock solar website" : "Pop out solar website"}
            className="shrink-0 px-1.5 py-0.5 border border-rule bg-background/60 font-mono text-[9px] uppercase tracking-wider text-slate-300 hover:border-accent hover:text-accent transition-colors cursor-pointer"
          >
            {floating ? "×" : "Pop out ↗"}
          </button>
        )}
      </div>

      {/* Solar Web App Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Solar monitoring website views"
        className="grid grid-cols-3 border-b border-rule bg-background/60 divide-x divide-rule"
      >
        {(
          [
            { id: "overview" as PortalTab, label: "Overview" },
            { id: "panels" as PortalTab, label: `Panels (${PANEL_COUNT})` },
            { id: "collection" as PortalTab, label: "Total Collection" },
          ]
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={cn(
                "relative py-2 px-2 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer",
                active ? "bg-accent/12 text-foreground" : "text-slate-400 hover:text-foreground"
              )}
            >
              {item.label}
              {item.id === "panels" && shadedCount > 0 && (
                <span className="ml-1 text-amber-400">!</span>
              )}
              {active && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-accent" />}
            </button>
          );
        })}
      </div>

      {tab === "overview" && (
        <>
          <dl className="grid grid-cols-2 sm:grid-cols-4 border-b border-rule divide-y sm:divide-y-0 sm:divide-x divide-rule">
            <div className="p-3">
              <dt className="font-mono text-[9px] uppercase tracking-wider text-slate-500">PV Output</dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                {kw.toFixed(2)}
                <span className="ml-1 text-[10px] font-normal text-slate-400">kW</span>
              </dd>
              <p className="font-mono text-[9px] text-slate-500">{Math.round((kw / PEAK_KW) * 100)}% of {PEAK_KW}kW</p>
            </div>
            <div className="p-3">
              <dt className="font-mono text-[9px] uppercase tracking-wider text-slate-500">Today</dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums text-accent">
                {harvested.toFixed(1)}
                <span className="ml-1 text-[10px] font-normal text-slate-400">kWh</span>
              </dd>
              <p className="font-mono text-[9px] text-slate-500">
                {dayCap > 0 ? Math.round((harvested / dayCap) * 100) : 0}% of day
              </p>
            </div>
            <div className="p-3">
              <dt className="font-mono text-[9px] uppercase tracking-wider text-slate-500">Net Flow</dt>
              <dd
                className={cn(
                  "mt-1 text-lg font-semibold tabular-nums",
                  exporting ? "text-[var(--rfid-ok)]" : "text-amber-400"
                )}
              >
                {exporting ? "+" : "−"}
                {Math.abs(netKw).toFixed(2)}
                <span className="ml-1 text-[10px] font-normal text-slate-400">kW</span>
              </dd>
              <p className="font-mono text-[9px] text-slate-500">{exporting ? "Exporting" : "Grid import"}</p>
            </div>
            <div className="p-3">
              <dt className="font-mono text-[9px] uppercase tracking-wider text-slate-500">Savings</dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums text-foreground">₱{savingsPhp}</dd>
              <p className="font-mono text-[9px] text-slate-500">{co2Saved} kg CO₂</p>
            </div>
          </dl>

          <PowerFlowDiagram kw={kw} loadKw={loadKw} batterySoc={batterySoc} />

          <div className="p-3.5">
            <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[9px] text-slate-500">
              <span className="uppercase tracking-wider">24h Generation vs Home Load</span>
              <span>{clock(hour)}</span>
            </div>
            <Chart hour={hour} factor={effectiveFactor} loadKw={loadKw} />
          </div>
        </>
      )}

      {tab === "panels" && (
        <div className="p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2 font-mono text-[9px] text-slate-400">
            <span className="uppercase tracking-wider">Per-Panel Telemetry</span>
            {shadedCount > 0 ? (
              <button
                type="button"
                onClick={onClearAllShade}
                className="text-amber-400 hover:text-foreground uppercase cursor-pointer"
              >
                Clear {shadedCount} shaded
              </button>
            ) : (
              <span>All strings optimal</span>
            )}
          </div>

          {shadedCount > 0 && (
            <div className="border border-amber-500/50 bg-amber-500/10 px-3 py-1.5 font-mono text-[10px] text-amber-300">
              Shading detected on {shadedCount} panel{shadedCount > 1 ? "s" : ""} — array output reduced.
            </div>
          )}

          <div className="space-y-2">
            {panelStats.map((p) => (
              <div
                key={p.id}
                className={cn(
                  "border p-2.5 bg-background/50 transition-colors",
                  p.isShaded ? "border-amber-500/60" : "border-rule"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-foreground">{p.name}</p>
                    <p className="font-mono text-[9px] text-slate-500">
                      {p.v}V · {p.a}A · {p.tempC}°C · {p.tilt}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right font-mono">
                      <p className="text-xs font-semibold text-foreground tabular-nums">{p.panelKw.toFixed(2)} kW</p>
                      <p className="text-[9px] text-accent tabular-nums">{p.panelKwh.toFixed(1)} kWh</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleShade(p.idx)}
                      className={cn(
                        "px-2 py-1 border font-mono text-[9px] uppercase tracking-wider transition-colors cursor-pointer",
                        p.isShaded
                          ? "border-amber-500 bg-amber-500/15 text-amber-400"
                          : "border-rule-strong text-slate-400 hover:border-accent hover:text-foreground"
                      )}
                    >
                      {p.isShaded ? "Shaded" : "Clear"}
                    </button>
                  </div>
                </div>
                <div className="mt-2 h-1.5 w-full bg-surface border border-rule overflow-hidden">
                  <div
                    className={cn("h-full transition-all duration-300", p.isShaded ? "bg-amber-400" : "bg-accent")}
                    style={{ width: `${clamp(p.pct / 100) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "collection" && (
        <div className="p-3.5 space-y-4">
          <dl className="grid grid-cols-3 border border-rule bg-background/50 divide-x divide-rule">
            <div className="p-2.5">
              <dt className="font-mono text-[8px] uppercase tracking-wider text-slate-500">7-Day Total</dt>
              <dd className="mt-1 text-base font-semibold tabular-nums text-foreground">
                {weekTotal.toFixed(1)}
                <span className="ml-0.5 text-[9px] font-normal text-slate-400">kWh</span>
              </dd>
            </div>
            <div className="p-2.5">
              <dt className="font-mono text-[8px] uppercase tracking-wider text-slate-500">This Month</dt>
              <dd className="mt-1 text-base font-semibold tabular-nums text-accent">
                {monthTotal.toFixed(0)}
                <span className="ml-0.5 text-[9px] font-normal text-slate-400">kWh</span>
              </dd>
            </div>
            <div className="p-2.5">
              <dt className="font-mono text-[8px] uppercase tracking-wider text-slate-500">Lifetime</dt>
              <dd className="mt-1 text-base font-semibold tabular-nums text-[var(--rfid-ok)]">
                {lifetimeMwh.toFixed(2)}
                <span className="ml-0.5 text-[9px] font-normal text-slate-400">MWh</span>
              </dd>
            </div>
          </dl>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[9px] text-slate-400">
              <span className="uppercase tracking-wider">Daily Array Collection (kWh)</span>
              <button
                type="button"
                onClick={handleExport}
                className="px-2 py-0.5 border border-rule-strong bg-background/70 text-[9px] uppercase tracking-wider text-slate-200 hover:border-accent hover:text-accent transition-colors cursor-pointer"
              >
                {exported ? "Exported CSV ✓" : "Export CSV ↓"}
              </button>
            </div>
            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-4 border-b border-rule pb-2">
              {weekDays.map((d) => {
                const isToday = d.day === "Today";
                const hPct = Math.max(6, Math.round((d.kwh / maxBar) * 100));
                return (
                  <div key={d.day} className="flex flex-col items-center justify-end h-full gap-1">
                    <span className="font-mono text-[8px] tabular-nums text-slate-400">
                      {d.kwh.toFixed(0)}
                    </span>
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className={cn(
                          "w-full transition-all duration-300",
                          isToday ? "bg-accent" : "bg-rule-strong hover:bg-accent/70"
                        )}
                        style={{ height: `${hPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-1.5 grid grid-cols-7 gap-2 text-center font-mono text-[9px] text-slate-500">
              {weekDays.map((d) => (
                <span key={d.day} className={d.day === "Today" ? "text-accent font-semibold" : undefined}>
                  {d.day}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Inverter Hardware Telemetry Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-t border-rule bg-background/60 font-mono text-[9px] text-slate-500">
        <span>DC BUS: {dcVoltage}V</span>
        <span>AC: 230V · 60Hz</span>
        <span>TEMP: {inverterTemp}°C</span>
      </div>
    </div>
  );
}

function FloatingSolarPortal(props: Omit<PortalProps, "floating" | "onDragStart">) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") props.onToggleFloat?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [props]);

  const startMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    const startX = e.clientX - offset.x;
    const startY = e.clientY - offset.y;

    const onMove = (ev: PointerEvent) => setOffset({ x: ev.clientX - startX, y: ev.clientY - startY });
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-label="Floating solar monitoring website"
      className="room-rfid rfid-float-bare w-[min(520px,calc(100vw-2rem))]"
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
    >
      <SolarPortal {...props} floating onDragStart={startMove} />
    </div>,
    document.body
  );
}

export default function SolarMonitor() {
  const [hour, setHour] = useState(12);
  const [playing, setPlaying] = useState(false);
  const [weatherId, setWeatherId] = useState<WeatherId>("clear");
  const [loadId, setLoadId] = useState<LoadId>("normal");
  const [shaded, setShaded] = useState<boolean[]>([false, false, false]);
  const [tab, setTab] = useState<PortalTab>("overview");
  const [poppedOut, setPoppedOut] = useState(false);
  const timer = useRef<number>(undefined);

  const weather = WEATHERS.find((w) => w.id === weatherId) ?? WEATHERS[0];
  const load = LOADS.find((l) => l.id === loadId) ?? LOADS[1];

  const arrayHealth =
    PANELS.reduce((sum, p, i) => sum + p.eff * (shaded[i] ? 0.35 : 1), 0) / PANEL_COUNT;
  const effectiveFactor = weather.factor * arrayHealth;

  const toggleShade = (index: number) => {
    setShaded((prev) => prev.map((val, i) => (i === index ? !val : val)));
  };

  const clearAllShade = () => setShaded([false, false, false]);

  useEffect(() => {
    if (!playing) return;
    timer.current = window.setInterval(() => setHour((h) => (h + PLAY_STEP) % 24), PLAY_MS);
    return () => window.clearInterval(timer.current);
  }, [playing]);

  const jump = (h: number) => {
    setPlaying(false);
    setHour(h);
  };

  const presets = [
    { label: "Dawn", h: 6.5 },
    { label: "Noon", h: 12 },
    { label: "Dusk", h: 17.5 },
    { label: "Night", h: 22 },
  ];

  const portalProps: Omit<PortalProps, "floating" | "onDragStart"> = {
    hour,
    weather,
    loadKw: load.kw,
    shaded,
    effectiveFactor,
    tab,
    setTab,
    onToggleShade: toggleShade,
    onClearAllShade: clearAllShade,
    onToggleFloat: () => setPoppedOut((p) => !p),
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 md:gap-10 items-start">
      {/* Left: Sky Scene + Time / Weather / Load Controls */}
      <div className="min-w-0 space-y-5">
        <Scene
          hour={hour}
          weather={weather}
          loadKw={load.kw}
          shaded={shaded}
          effectiveFactor={effectiveFactor}
          onToggleShade={toggleShade}
        />

        {/* Time-of-Day Scrubber */}
        <div className="border border-rule bg-surface/40 p-3.5">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="solar-hour" className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Time of day
            </label>
            <span className="font-mono text-xs text-foreground">{clock(hour)}</span>
          </div>
          <input
            id="solar-hour"
            type="range"
            min={0}
            max={23.75}
            step={0.25}
            value={hour}
            onChange={(e) => jump(Number(e.target.value))}
            className="solar-range mt-2 w-full"
          />
          <div className="mt-3 flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => jump(p.h)}
                aria-pressed={!playing && Math.abs(hour - p.h) < 0.3}
                className={cn(
                  "solar-chip cursor-pointer",
                  !playing && Math.abs(hour - p.h) < 0.3 && "solar-chip-on"
                )}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-pressed={playing}
              className={cn("solar-chip cursor-pointer ml-auto", playing && "solar-chip-on")}
            >
              {playing ? "Pause" : "Play Day"}
            </button>
          </div>
        </div>

        {/* Weather & Home Load Simulators */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="border border-rule bg-surface/40 p-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400 mb-2">
              Weather Irradiance
            </p>
            <div className="flex flex-wrap gap-1.5">
              {WEATHERS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setWeatherId(w.id)}
                  className={cn(
                    "px-2 py-1 border font-mono text-[10px] transition-colors cursor-pointer rounded-none",
                    weatherId === w.id
                      ? "border-accent bg-accent/15 text-foreground"
                      : "border-rule text-slate-400 hover:border-rule-strong hover:text-foreground"
                  )}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border border-rule bg-surface/40 p-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400 mb-2">
              Home Load Demand
            </p>
            <div className="flex flex-wrap gap-1.5">
              {LOADS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLoadId(l.id)}
                  className={cn(
                    "px-2 py-1 border font-mono text-[10px] transition-colors cursor-pointer rounded-none",
                    loadId === l.id
                      ? "border-accent bg-accent/15 text-foreground"
                      : "border-rule text-slate-400 hover:border-rule-strong hover:text-foreground"
                  )}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right: Solar Tracking & Collection Website */}
      <div className="min-w-0">
        <p className="font-mono text-xs text-slate-400">Solar tracking &amp; total collection website</p>
        <div className="mt-3">
          {poppedOut ? (
            <div className="border border-dashed border-rule-strong bg-surface/40 p-8 text-center space-y-3">
              <p className="font-mono text-xs uppercase tracking-wider text-accent">
                Solar Website Floating
              </p>
              <p className="text-xs text-slate-400">
                Drag the floating browser window anywhere on screen while adjusting the sun, weather, or panel shading.
              </p>
              <button
                type="button"
                onClick={() => setPoppedOut(false)}
                className="px-3 py-1.5 border border-rule-strong bg-surface font-mono text-xs text-foreground hover:border-accent transition-colors cursor-pointer"
              >
                Dock website back here
              </button>
            </div>
          ) : (
            <SolarPortal {...portalProps} />
          )}
        </div>
        <p className="mt-4 text-xs text-slate-500">
          Click any panel on the scene or in the Panels tab to simulate shading, export a live CSV report, or pop out the website.
        </p>
      </div>

      {poppedOut && <FloatingSolarPortal {...portalProps} />}
    </div>
  );
}
