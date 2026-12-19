"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { portfolioData } from "@/data/portfolio";
import { cn } from "@/lib/utils";

export type WifiFeatureKind = "both" | "nfc" | "qr" | "calling-card";
type CardType = "wifi" | "calling-card";
type Phase =
  | "idle"
  | "camera"
  | "reading-nfc"
  | "reading-qr"
  | "prompt"
  | "joining"
  | "connected"
  | "card-open"
  | "no-nfc";
type Method = "NFC Tap" | "QR Code";
type Security = "WPA2/WPA3" | "WPA2" | "Open";
type DragState = { x: number; y: number; active: boolean; over: boolean };
type LogEntry = { id: number; at: string; method: string; detail: string; tone: "ok" | "warn" | "muted" };

type Preset = { ssid: string; security: Security; band: string; ip: string; speed: string };
const PRESETS: Preset[] = [
  { ssid: "ATech_Guest_5G", security: "WPA2/WPA3", band: "5 GHz", ip: "192.168.1.42", speed: "340 Mbps" },
  { ssid: "Lobby_Visitor", security: "WPA2", band: "2.4 / 5 GHz", ip: "10.0.12.88", speed: "185 Mbps" },
  { ssid: "Cafe_Free_WiFi", security: "Open", band: "2.4 GHz", ip: "172.16.4.19", speed: "95 Mbps" },
];

const CONTACT = {
  name: portfolioData.bio.name,
  role: `${portfolioData.bio.title} · System Analyst & Full Stack Dev`,
  email: portfolioData.bio.email,
  phone: portfolioData.bio.phone,
  address: portfolioData.bio.address,
  website: "https://ermanacecerujano.vercel.app",
  websiteHost: "ermanacecerujano.vercel.app",
  github: portfolioData.bio.socials.github,
  linkedin: portfolioData.bio.socials.linkedin,
};

const DRAG_THRESHOLD = 5;
const DROP_PADDING = 18;
const MAX_LOG = 5;

const timeNow = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

function downloadVCard() {
  const vcard = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "N:Cerujano;Erman Ace;M.;;",
    `FN:${CONTACT.name}`,
    `TITLE:${CONTACT.role}`,
    `TEL;TYPE=CELL:+63${CONTACT.phone.replace(/^0/, "").replace(/\s+/g, "")}`,
    `EMAIL;TYPE=INTERNET:${CONTACT.email}`,
    `ADR;TYPE=HOME:;;${CONTACT.address};;;;Philippines`,
    `URL:${CONTACT.website}`,
    `X-SOCIALPROFILE;TYPE=github:${CONTACT.github}`,
    `X-SOCIALPROFILE;TYPE=linkedin:${CONTACT.linkedin}`,
    "END:VCARD",
  ].join("\r\n");

  const blob = new Blob([vcard], { type: "text/vcard;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "Erman-Ace-Cerujano.vcf";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Deterministic 15x15 QR matrix that visually updates with the payload while keeping real finder patterns
function buildQrMatrix(seed: string): boolean[][] {
  const N = 15;
  const grid: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));
  const setFinder = (ox: number, oy: number) => {
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        const border = x === 0 || y === 0 || x === 4 || y === 4;
        const center = x === 2 && y === 2;
        grid[oy + y][ox + x] = border || center;
      }
    }
  };
  setFinder(0, 0);
  setFinder(N - 5, 0);
  setFinder(0, N - 5);

  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const inTL = x < 6 && y < 6;
      const inTR = x >= N - 6 && y < 6;
      const inBL = x < 6 && y >= N - 6;
      if (inTL || inTR || inBL) continue;
      h = Math.imul(h ^ (x * 31 + y * 17), 2246822519);
      grid[y][x] = ((h >>> 16) & 1) === 1;
    }
  }
  return grid;
}

function QrSvg({ seed, className = "w-16 h-16" }: { seed: string; className?: string }) {
  const matrix = buildQrMatrix(seed);
  const N = matrix.length;
  return (
    <svg
      viewBox={`0 0 ${N} ${N}`}
      className={cn("block bg-white p-1", className)}
      shapeRendering="crispEdges"
      aria-hidden
    >
      {matrix.map((row, y) =>
        row.map((on, x) =>
          on ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#0c0c0e" /> : null
        )
      )}
    </svg>
  );
}

function WifiSignalIcon({ connected, className = "w-3.5 h-3.5" }: { connected: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn(className, connected ? "text-[var(--rfid-ok)]" : "text-slate-500")}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      aria-hidden
    >
      <path d="M5 12.55a11 11 0 0 1 14.08 0" />
      <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
      <circle cx="12" cy="19.5" r="1" fill="currentColor" />
    </svg>
  );
}

function NfcWaveIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
      <path d="M6.5 10.5a2 2 0 0 1 0 3" />
      <path d="M9.5 8a5.5 5.5 0 0 1 0 8" />
      <path d="M12.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}

// X-Ray view of the internal 13.56 MHz copper NFC antenna coil & NTAG215 microchip
function NfcCoilXray({ label }: { label: string }) {
  return (
    <div className="relative h-full w-full flex flex-col justify-between">
      <svg
        viewBox="0 0 240 136"
        className="absolute inset-0 w-full h-full opacity-90 pointer-events-none"
        fill="none"
        aria-hidden
      >
        <rect x="8" y="8" width="224" height="120" stroke="#d4af37" strokeWidth="1.4" strokeOpacity="0.85" />
        <rect x="14" y="14" width="212" height="108" stroke="#d4af37" strokeWidth="1.2" strokeOpacity="0.65" />
        <rect x="20" y="20" width="200" height="96" stroke="#d4af37" strokeWidth="1" strokeOpacity="0.45" />
        <path d="M 20 68 L 96 68 M 144 68 L 220 68" stroke="#d4af37" strokeWidth="1.4" strokeOpacity="0.85" />
        <rect x="96" y="54" width="48" height="28" fill="#18150b" stroke="#d4af37" strokeWidth="1.5" />
        <rect x="108" y="61" width="24" height="14" fill="#d4af37" fillOpacity="0.25" stroke="#d4af37" strokeWidth="1" />
      </svg>
      <div className="relative z-10 flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-accent">
        <span>X-Ray · Internal Coil</span>
        <span>NTAG215 · 504B</span>
      </div>
      <div className="relative z-10 flex items-end justify-between font-mono text-[9px] text-slate-300">
        <span>13.56 MHz ISO 14443-A</span>
        <span className="truncate max-w-[130px] text-accent">{label}</span>
      </div>
    </div>
  );
}

function SmartCardFace({
  cardType,
  ssid,
  security,
  badge,
  xray = false,
  compact = false,
}: {
  cardType: CardType;
  ssid: string;
  security: Security;
  badge?: string;
  xray?: boolean;
  compact?: boolean;
}) {
  if (xray) {
    return <NfcCoilXray label={cardType === "wifi" ? `NDEF: ${ssid}` : `vCard · ${CONTACT.websiteHost}`} />;
  }

  if (cardType === "calling-card") {
    return (
      <div className={cn("flex items-stretch justify-between gap-3 h-full", compact && "gap-2")}>
        <div className="min-w-0 flex flex-col justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-grid place-items-center w-6 h-6 border border-accent/70 bg-accent/15 font-mono text-[10px] font-semibold text-accent shrink-0">
              EC
            </span>
            <NfcWaveIcon className="w-4 h-4 text-accent/90 shrink-0" />
          </div>
          <div className="mt-3">
            <p className="font-mono text-[9px] uppercase tracking-wider text-accent/90">
              {badge ?? "Tap NFC or Scan QR"}
            </p>
            <p className={cn("mt-0.5 font-semibold tracking-tight text-foreground truncate", compact ? "text-xs" : "text-sm")}>
              {CONTACT.name}
            </p>
            <p className="font-mono text-[10px] opacity-75 truncate">{CONTACT.websiteHost}</p>
          </div>
        </div>

        <div className="shrink-0 flex flex-col items-end justify-between">
          <QrSvg seed={`vcard:${CONTACT.website}`} className={compact ? "w-12 h-12" : "w-16 h-16"} />
          <span className="font-mono text-[8px] uppercase tracking-wider opacity-65">vCard + NFC</span>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex items-stretch justify-between gap-3 h-full", compact && "gap-2")}>
      <div className="min-w-0 flex flex-col justify-between">
        <div className="flex items-center gap-2">
          <span aria-hidden className="rfid-chip shrink-0" />
          <NfcWaveIcon className="w-4 h-4 text-accent/90 shrink-0" />
        </div>
        <div className="mt-3">
          <p className="font-mono text-[9px] uppercase tracking-wider text-accent/90">
            {badge ?? "Tap NFC or Scan QR"}
          </p>
          <p className={cn("mt-0.5 font-semibold tracking-tight text-foreground truncate", compact ? "text-xs" : "text-sm")}>
            {ssid}
          </p>
          <p className="font-mono text-[10px] opacity-75">{security} · 13.56 MHz</p>
        </div>
      </div>

      <div className="shrink-0 flex flex-col items-end justify-between">
        <QrSvg seed={`${ssid}:${security}`} className={compact ? "w-12 h-12" : "w-16 h-16"} />
        <span className="font-mono text-[8px] uppercase tracking-wider opacity-65">QR + NFC</span>
      </div>
    </div>
  );
}

function DragCardGhost({
  drag,
  cardType,
  ssid,
  security,
  nfcEnabled,
  inCamera,
}: {
  drag: DragState | null;
  cardType: CardType;
  ssid: string;
  security: Security;
  nfcEnabled: boolean;
  inCamera: boolean;
}) {
  if (!drag?.active || typeof document === "undefined") return null;
  const { x, y, over } = drag;
  const actionLabel = over
    ? inCamera
      ? "Drop to scan QR"
      : nfcEnabled
        ? "Drop to tap NFC"
        : "NFC is off"
    : "Drag to phone";

  return createPortal(
    <div
      aria-hidden
      className={cn(
        "rfid-card rfid-card-ok rfid-drag-ghost w-[236px] text-left",
        over && "rfid-drag-ghost-over"
      )}
      style={{
        transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${over ? "0deg" : "-4deg"}) scale(${over ? 0.94 : 1.03})`,
      }}
    >
      <SmartCardFace cardType={cardType} ssid={ssid} security={security} badge={actionLabel} compact />
    </div>,
    document.body
  );
}

const NOTE = "An illustration of how the smart NFC + QR card behaves. Wi-Fi status is simulated; Save Contact downloads a real .vcf vCard.";

export default function WifiCardDemo({ kind = "both" }: { kind?: WifiFeatureKind }) {
  const [cardType, setCardType] = useState<CardType>(kind === "calling-card" ? "calling-card" : "wifi");
  const [presetIdx, setPresetIdx] = useState(0);
  const [customSsid, setCustomSsid] = useState(PRESETS[0].ssid);
  const [security, setSecurity] = useState<Security>(PRESETS[0].security);
  const [xray, setXray] = useState(false);

  const [nfcEnabled, setNfcEnabled] = useState(kind !== "qr");
  const [phase, setPhase] = useState<Phase>(kind === "qr" ? "camera" : "idle");
  const [method, setMethod] = useState<Method | null>(null);
  const [contactSaved, setContactSaved] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [drag, setDrag] = useState<DragState | null>(null);

  const phoneRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<number[]>([]);
  const nextId = useRef(0);
  const suppressClick = useRef(false);

  // Sync cardType if parent mode tab changes
  useEffect(() => {
    if (kind === "calling-card") {
      setCardType("calling-card");
      setPhase("idle");
    } else if (kind === "qr") {
      setNfcEnabled(false);
      setPhase("camera");
    } else if (kind === "nfc") {
      setCardType("wifi");
      setNfcEnabled(true);
      setPhase("idle");
    }
  }, [kind]);

  const activePreset = PRESETS[presetIdx];
  const ssid = customSsid.trim() || "ATech_Guest_5G";
  const qrType = security === "Open" ? "nopass" : "WPA";
  const qrPayload =
    cardType === "calling-card"
      ? CONTACT.website
      : security === "Open"
        ? `WIFI:T:nopass;S:${ssid};;`
        : `WIFI:T:${qrType};S:${ssid};P:••••••••;;`;

  const stateRef = useRef({ phase, nfcEnabled, ssid, cardType });
  stateRef.current = { phase, nfcEnabled, ssid, cardType };

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const record = (m: string, detail: string, tone: LogEntry["tone"]) =>
    setLog((list) => [{ id: nextId.current++, at: timeNow(), method: m, detail, tone }, ...list].slice(0, MAX_LOG));

  const switchCardType = (next: CardType) => {
    clearTimers();
    setCardType(next);
    setPhase("idle");
    setMethod(null);
    setContactSaved(false);
  };

  const selectPreset = (idx: number) => {
    setPresetIdx(idx);
    setCustomSsid(PRESETS[idx].ssid);
    setSecurity(PRESETS[idx].security);
    if (phase === "connected" || phase === "prompt") {
      clearTimers();
      setPhase("idle");
      setMethod(null);
    }
  };

  const detectCard = (via: Method) => {
    clearTimers();
    setMethod(via);
    setContactSaved(false);
    setPhase(via === "NFC Tap" ? "reading-nfc" : "reading-qr");

    timers.current.push(
      window.setTimeout(() => {
        if (stateRef.current.cardType === "calling-card") {
          setPhase("card-open");
          record(via, `Opened ${CONTACT.name} calling card`, "ok");
        } else {
          setPhase("prompt");
        }
      }, 650)
    );
  };

  const confirmJoin = () => {
    if (!method) return;
    clearTimers();
    setPhase("joining");
    const targetSsid = stateRef.current.ssid;
    const via = method;

    timers.current.push(
      window.setTimeout(() => {
        setPhase("connected");
        record(via, `Connected to ${targetSsid}`, "ok");
      }, 650)
    );
  };

  const cancelPrompt = () => {
    clearTimers();
    setPhase("idle");
    setMethod(null);
    record("Wi-Fi", "Join cancelled by user", "muted");
  };

  const handleSaveContact = () => {
    downloadVCard();
    setContactSaved(true);
    record("vCard", `Saved ${CONTACT.name} (.vcf)`, "ok");
  };

  const triggerCardAction = () => {
    const { phase: cur, nfcEnabled: hasNfc } = stateRef.current;
    if (cur === "reading-nfc" || cur === "reading-qr" || cur === "joining") return;
    if (cur === "camera") {
      detectCard("QR Code");
      return;
    }
    if (!hasNfc) {
      clearTimers();
      setPhase("no-nfc");
      record("NFC Tap", "Phone NFC is off — use QR scan", "warn");
      timers.current.push(
        window.setTimeout(() => {
          setPhase("idle");
        }, 2200)
      );
      return;
    }
    detectCard("NFC Tap");
  };

  const openCamera = () => {
    clearTimers();
    setPhase("camera");
  };

  const triggerQrScan = () => {
    if (phase === "reading-nfc" || phase === "reading-qr" || phase === "joining") return;
    detectCard("QR Code");
  };

  const disconnect = () => {
    clearTimers();
    setPhase("idle");
    setMethod(null);
    setContactSaved(false);
    record(
      cardType === "calling-card" ? "Card" : "Wi-Fi",
      cardType === "calling-card" ? "Closed calling card" : `Disconnected from ${ssid}`,
      "muted"
    );
  };

  const isOverPhone = (x: number, y: number) => {
    const el = phoneRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return (
      x >= rect.left - DROP_PADDING &&
      x <= rect.right + DROP_PADDING &&
      y >= rect.top - DROP_PADDING &&
      y <= rect.bottom + DROP_PADDING
    );
  };

  const startCardDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || phase === "reading-nfc" || phase === "reading-qr" || phase === "joining") return;
    const startX = e.clientX;
    const startY = e.clientY;
    let active = false;
    suppressClick.current = false;

    const onMove = (ev: PointerEvent) => {
      if (!active && Math.hypot(ev.clientX - startX, ev.clientY - startY) >= DRAG_THRESHOLD) {
        active = true;
        suppressClick.current = true;
      }
      if (!active) return;
      setDrag({ x: ev.clientX, y: ev.clientY, active: true, over: isOverPhone(ev.clientX, ev.clientY) });
    };

    const cleanup = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };

    const onUp = (ev: PointerEvent) => {
      cleanup();
      if (active) {
        const dropped = isOverPhone(ev.clientX, ev.clientY);
        setDrag(null);
        if (dropped) {
          triggerCardAction();
        }
        window.setTimeout(() => {
          suppressClick.current = false;
        }, 0);
      }
    };

    const onCancel = () => {
      cleanup();
      setDrag(null);
      suppressClick.current = false;
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
  };

  const handleCardClick = () => {
    if (suppressClick.current) return;
    triggerCardAction();
  };

  const busy = phase === "reading-nfc" || phase === "reading-qr" || phase === "joining";
  const connected = phase === "connected";
  const inCamera = phase === "camera" || phase === "reading-qr";
  const showNfcControls = kind !== "qr";
  const showQrControls = kind !== "nfc";
  const qrSeed = cardType === "calling-card" ? `vcard:${CONTACT.website}` : `${ssid}:${security}`;

  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 md:gap-10 items-start">
      {/* Left: Smartphone Drop Zone & Live OS Screen */}
      <div className="rfid-wall relative flex flex-col items-center justify-center px-4 py-8">
        <div
          ref={phoneRef}
          className={cn(
            "rfid-phone-device w-[264px] select-none transition-shadow duration-200",
            drag?.over && "ring-2 ring-accent shadow-[0_0_34px_-4px_color-mix(in_srgb,var(--accent)_65%,transparent)]"
          )}
        >
          <span aria-hidden className="rfid-phone-btn-l1" />
          <span aria-hidden className="rfid-phone-btn-l2" />
          <span aria-hidden className="rfid-phone-btn-r" />

          <div className="rfid-phone-screen relative flex flex-col">
            {/* OS Status Bar */}
            <div className="relative flex items-center justify-between px-4 pt-2.5 pb-1.5 font-mono text-[9px] text-slate-300">
              <span>9:41</span>
              <span aria-hidden className="rfid-phone-island" />
              <span className="flex items-center gap-1.5">
                <WifiSignalIcon connected={connected} className="w-3 h-3" />
                <span className="inline-flex items-center w-4 h-2 border border-current p-[1px]" aria-hidden>
                  <span className="block w-full h-full bg-current" />
                </span>
              </span>
            </div>

            {/* Phone App Header */}
            <div className="flex items-center justify-between px-4 py-2 border-b border-rule/80">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-foreground leading-none">
                  {cardType === "calling-card" ? "Smart Calling Card" : "Wi-Fi Provision"}
                </p>
                <p className="mt-0.5 font-mono text-[9px] text-slate-400 truncate">
                  {phase === "card-open"
                    ? CONTACT.websiteHost
                    : connected
                      ? ssid
                      : "Waiting for card"}
                </p>
              </div>
              <span
                className={cn(
                  "shrink-0 px-1.5 py-0.5 border font-mono text-[8px] uppercase tracking-wider",
                  nfcEnabled
                    ? "border-accent/60 bg-accent/10 text-accent"
                    : "border-rule text-slate-500"
                )}
              >
                {nfcEnabled ? "NFC ON" : "NFC OFF"}
              </span>
            </div>

            {/* Phone Main Screen State */}
            <div className="flex-1 flex flex-col items-center justify-center px-4 py-4 text-center relative">
              {phase === "card-open" ? (
                /* Digital Calling Card Profile inside the Phone */
                <div className="w-full space-y-2.5 text-left">
                  <div className="flex items-center gap-2.5">
                    <span className="w-10 h-10 shrink-0 grid place-items-center border border-accent bg-accent/15 font-mono text-xs font-semibold text-accent">
                      EC
                    </span>
                    <div className="min-w-0">
                      <p className="font-mono text-[8px] uppercase tracking-wider text-[var(--rfid-ok)]">
                        Opened via {method}
                      </p>
                      <p className="text-xs font-semibold text-foreground truncate">{CONTACT.name}</p>
                      <p className="font-mono text-[9px] text-slate-400 truncate">{CONTACT.role}</p>
                    </div>
                  </div>

                  {/* Primary Save Contact (.vcf) button */}
                  <button
                    type="button"
                    onClick={handleSaveContact}
                    className={cn(
                      "w-full py-2 border font-mono text-[10px] uppercase tracking-wider font-semibold transition-colors cursor-pointer",
                      contactSaved
                        ? "border-[var(--rfid-ok)] bg-[var(--rfid-ok)]/15 text-[var(--rfid-ok)]"
                        : "border-accent bg-accent/15 text-foreground hover:bg-accent hover:text-black"
                    )}
                  >
                    {contactSaved ? "Saved to Contacts (.vcf) ✓" : "Save Contact (.vcf)"}
                  </button>

                  {/* Quick Actions Grid */}
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-[9px]">
                    <a
                      href={CONTACT.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => record("Web", `Visited ${CONTACT.websiteHost}`, "ok")}
                      className="py-1.5 px-2 border border-rule-strong bg-background/70 text-center text-slate-200 hover:border-accent hover:text-accent transition-colors"
                    >
                      Website ↗
                    </a>
                    <a
                      href={`tel:${CONTACT.phone.replace(/\s+/g, "")}`}
                      onClick={() => record("Call", `Dialed ${CONTACT.phone}`, "ok")}
                      className="py-1.5 px-2 border border-rule-strong bg-background/70 text-center text-slate-200 hover:border-accent hover:text-accent transition-colors"
                    >
                      Call
                    </a>
                    <a
                      href={`mailto:${CONTACT.email}`}
                      onClick={() => record("Email", `Emailed ${CONTACT.email}`, "ok")}
                      className="py-1.5 px-2 border border-rule-strong bg-background/70 text-center text-slate-200 hover:border-accent hover:text-accent transition-colors"
                    >
                      Email
                    </a>
                    <a
                      href={CONTACT.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => record("Social", "Opened GitHub profile", "ok")}
                      className="py-1.5 px-2 border border-rule-strong bg-background/70 text-center text-slate-200 hover:border-accent hover:text-accent transition-colors"
                    >
                      GitHub ↗
                    </a>
                    <a
                      href={CONTACT.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => record("Social", "Opened LinkedIn profile", "ok")}
                      className="col-span-2 py-1.5 px-2 border border-rule-strong bg-background/70 text-center text-slate-200 hover:border-accent hover:text-accent transition-colors"
                    >
                      LinkedIn ↗
                    </a>
                  </div>

                  {/* Contact Meta + Close */}
                  <div className="border-t border-rule pt-2 flex items-center justify-between gap-2 font-mono text-[8px] text-slate-400">
                    <span className="truncate">{CONTACT.phone}</span>
                    <button
                      type="button"
                      onClick={disconnect}
                      className="shrink-0 text-slate-400 hover:text-foreground uppercase cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : phase === "connected" ? (
                <div className="w-full space-y-3.5">
                  <div className="mx-auto w-14 h-14 grid place-items-center border border-[var(--rfid-ok)]/60 bg-[var(--rfid-ok)]/12">
                    <WifiSignalIcon connected className="w-7 h-7" />
                  </div>
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-wider text-[var(--rfid-ok)]">
                      Connected · {method}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-foreground truncate">{ssid}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 border border-rule bg-background/60 p-2 font-mono text-[8px] text-left">
                    <div>
                      <span className="text-slate-500 block">SECURITY</span>
                      <span className="text-slate-200">{security}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">LINK SPEED</span>
                      <span className="text-[var(--rfid-ok)]">{activePreset.speed}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">BAND</span>
                      <span className="text-slate-200">{activePreset.band}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">IP ADDR</span>
                      <span className="text-slate-200">{activePreset.ip}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={disconnect}
                    className="w-full py-2 border border-rule-strong font-mono text-[10px] uppercase tracking-wider text-slate-300 hover:border-accent hover:text-foreground transition-colors cursor-pointer"
                  >
                    Disconnect
                  </button>
                </div>
              ) : phase === "reading-nfc" || phase === "joining" ? (
                <div className="space-y-3">
                  <div className="mx-auto w-16 h-16 grid place-items-center border border-accent bg-accent/10 text-accent animate-pulse">
                    {phase === "reading-nfc" ? (
                      <NfcWaveIcon className="w-8 h-8" />
                    ) : (
                      <WifiSignalIcon connected={false} className="w-7 h-7 text-accent" />
                    )}
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-accent">
                      {phase === "reading-nfc" ? "Reading NFC Tag…" : "Joining Network…"}
                    </p>
                    <p className="mt-1 font-mono text-[9px] text-slate-400">
                      {phase === "reading-nfc"
                        ? cardType === "calling-card"
                          ? "Loading vCard & profile URL"
                          : "Decoding NDEF Wi-Fi record"
                        : `Authenticating ${ssid}`}
                    </p>
                  </div>
                </div>
              ) : inCamera ? (
                <div className="w-full space-y-3">
                  <div className="relative mx-auto w-36 h-36 border border-rule-strong bg-black/75 grid place-items-center overflow-hidden">
                    <span aria-hidden className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-accent" />
                    <span aria-hidden className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-accent" />
                    <span aria-hidden className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-accent" />
                    <span aria-hidden className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-accent" />
                    <span aria-hidden className="wifi-scan-line" />
                    <QrSvg seed={qrSeed} className={cn("w-20 h-20 transition-opacity", phase === "reading-qr" ? "opacity-100" : "opacity-65")} />
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-accent">
                      {phase === "reading-qr" ? "QR Decoded…" : drag?.over ? "Drop Card to Scan" : "Camera QR Scanner"}
                    </p>
                    <p className="mt-0.5 font-mono text-[9px] text-slate-400 truncate">
                      {phase === "reading-qr"
                        ? cardType === "calling-card"
                          ? CONTACT.websiteHost
                          : ssid
                        : "Drop card here or tap Scan"}
                    </p>
                  </div>
                  {phase === "camera" && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={triggerQrScan}
                        className="py-1.5 border border-accent bg-accent/15 font-mono text-[10px] uppercase tracking-wider text-foreground hover:bg-accent hover:text-black transition-colors cursor-pointer"
                      >
                        Scan QR
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhase("idle")}
                        className="py-1.5 border border-rule font-mono text-[10px] uppercase tracking-wider text-slate-400 hover:text-foreground transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ) : phase === "no-nfc" ? (
                <div className="w-full space-y-3">
                  <div className="mx-auto w-14 h-14 grid place-items-center border border-[var(--rfid-bad)]/60 bg-[var(--rfid-bad)]/10 text-[var(--rfid-bad)] font-mono text-xs font-bold">
                    NO NFC
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--rfid-bad)]">
                      NFC Unavailable
                    </p>
                    <p className="mt-1 font-mono text-[9px] text-slate-400">
                      Use the camera to scan the printed QR code instead.
                    </p>
                  </div>
                  {showQrControls && (
                    <button
                      type="button"
                      onClick={openCamera}
                      className="w-full py-1.5 border border-accent bg-accent/15 font-mono text-[10px] uppercase tracking-wider text-foreground cursor-pointer"
                    >
                      Open QR Scanner
                    </button>
                  )}
                </div>
              ) : (
                <div className="w-full space-y-3">
                  <div
                    className={cn(
                      "mx-auto w-16 h-16 grid place-items-center border transition-all",
                      drag?.over
                        ? "border-accent bg-accent/15 text-accent scale-105"
                        : "border-dashed border-rule-strong text-slate-400"
                    )}
                  >
                    <NfcWaveIcon className="w-7 h-7" />
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-foreground">
                      {drag?.over
                        ? nfcEnabled
                          ? "Drop Card to Read NFC"
                          : "NFC Disabled"
                        : nfcEnabled
                          ? "Ready for NFC Tap"
                          : "NFC Disabled"}
                    </p>
                    <p className="mt-1 font-mono text-[9px] text-slate-400">
                      {nfcEnabled
                        ? cardType === "calling-card"
                          ? "Drag the calling card onto this phone"
                          : "Drag the Wi-Fi card onto this phone"
                        : "Enable NFC or scan the printed QR code"}
                    </p>
                  </div>
                  {showQrControls && (
                    <button
                      type="button"
                      onClick={openCamera}
                      className="w-full py-1.5 border border-rule-strong bg-surface/60 font-mono text-[10px] uppercase tracking-wider text-slate-300 hover:border-accent hover:text-foreground transition-colors cursor-pointer"
                    >
                      Scan Printed QR
                    </button>
                  )}
                </div>
              )}

              {/* Native OS "Join Wi-Fi Network?" Bottom Sheet */}
              {phase === "prompt" && (
                <div className="absolute inset-x-2 bottom-2 z-20 border border-accent/80 bg-[var(--exhibit-mat)] p-3 text-left shadow-[0_-12px_32px_rgb(0_0_0_/_0.85)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[8px] uppercase tracking-wider text-accent">
                      Detected via {method}
                    </span>
                    <span className="font-mono text-[8px] text-slate-400">{security}</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-foreground truncate">
                    Join &ldquo;{ssid}&rdquo;?
                  </p>
                  <p className="mt-0.5 font-mono text-[9px] text-slate-400">
                    Credentials pre-loaded from smart card.
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={confirmJoin}
                      className="py-1.5 border border-[var(--rfid-ok)] bg-[var(--rfid-ok)]/15 font-mono text-[10px] uppercase tracking-wider text-[var(--rfid-ok)] hover:bg-[var(--rfid-ok)] hover:text-[#04130a] transition-colors cursor-pointer"
                    >
                      Join
                    </button>
                    <button
                      type="button"
                      onClick={cancelPrompt}
                      className="py-1.5 border border-rule-strong font-mono text-[10px] uppercase tracking-wider text-slate-400 hover:text-foreground transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Home Gesture Indicator */}
            <div className="py-2 flex justify-center bg-background/70 border-t border-rule/60">
              <span aria-hidden className="w-20 h-1 rounded-full bg-slate-500/50" />
            </div>
          </div>
        </div>
      </div>

      {/* Right: Card Profile Switcher + Physical Smart Card + Controls + Payload Log */}
      <div className="min-w-0">
        {/* Card Profile Switcher: Wi-Fi Card vs Calling Card */}
        {kind !== "calling-card" && (
          <div className="mb-4 grid grid-cols-2 border border-rule-strong bg-surface/50 divide-x divide-rule">
            <button
              type="button"
              onClick={() => switchCardType("wifi")}
              className={cn(
                "px-3 py-2 font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer rounded-none",
                cardType === "wifi"
                  ? "bg-accent/15 text-foreground"
                  : "text-slate-400 hover:text-foreground"
              )}
            >
              Wi-Fi Card
            </button>
            <button
              type="button"
              onClick={() => switchCardType("calling-card")}
              className={cn(
                "px-3 py-2 font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer rounded-none",
                cardType === "calling-card"
                  ? "bg-accent/15 text-foreground"
                  : "text-slate-400 hover:text-foreground"
              )}
            >
              Calling Card
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-xs text-slate-400">
            Drag the smart card onto the phone (or click)
          </p>
          <button
            type="button"
            onClick={() => setXray((v) => !v)}
            className={cn(
              "px-2 py-0.5 border font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer rounded-none",
              xray
                ? "border-accent bg-accent/15 text-accent"
                : "border-rule text-slate-400 hover:border-rule-strong hover:text-foreground"
            )}
          >
            {xray ? "Show Front" : "X-Ray Coil"}
          </button>
        </div>

        {/* Draggable Physical NFC + QR Smart Card */}
        <button
          type="button"
          onPointerDown={startCardDrag}
          onClick={handleCardClick}
          disabled={busy}
          className={cn(
            "rfid-card rfid-card-ok mt-3 w-full max-w-[350px] text-left",
            drag?.active && "rfid-card-dragging"
          )}
        >
          <SmartCardFace
            cardType={cardType}
            ssid={ssid}
            security={security}
            xray={xray}
            badge={drag?.active ? "Dragging to phone…" : "Drag onto phone ↗"}
          />
        </button>

        {/* Wi-Fi Programmer OR Calling Card Info Summary */}
        {cardType === "wifi" ? (
          <div className="mt-5 border border-rule bg-surface/40 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Program Card Network
              </p>
              <div className="flex flex-wrap gap-1">
                {PRESETS.map((p, i) => (
                  <button
                    key={p.ssid}
                    type="button"
                    onClick={() => selectPreset(i)}
                    className={cn(
                      "px-2 py-0.5 border font-mono text-[9px] transition-colors cursor-pointer rounded-none",
                      presetIdx === i && customSsid === p.ssid
                        ? "border-accent bg-accent/15 text-foreground"
                        : "border-rule text-slate-400 hover:text-foreground"
                    )}
                  >
                    {p.ssid.split("_")[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
              <input
                type="text"
                value={customSsid}
                maxLength={24}
                onChange={(e) => setCustomSsid(e.target.value)}
                aria-label="Wi-Fi network name (SSID)"
                placeholder="Wi-Fi SSID"
                className="px-2.5 py-1.5 border border-rule-strong bg-background font-mono text-xs text-foreground focus:outline-none focus:border-accent rounded-none"
              />
              <select
                value={security}
                onChange={(e) => setSecurity(e.target.value as Security)}
                aria-label="Wi-Fi security type"
                className="px-2.5 py-1.5 border border-rule-strong bg-background font-mono text-xs text-foreground focus:outline-none focus:border-accent rounded-none cursor-pointer"
              >
                <option value="WPA2/WPA3">WPA2/WPA3</option>
                <option value="WPA2">WPA2</option>
                <option value="Open">Open</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="mt-5 border border-rule bg-surface/40 p-3.5 space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Calling Card Actions on Tap / Scan
            </p>
            <p className="text-xs text-slate-300 leading-relaxed">
              Tapping via NFC or scanning the printed QR opens the digital profile to save a{" "}
              <span className="font-mono text-accent">.vcf</span> contact, visit{" "}
              <span className="font-mono text-foreground">{CONTACT.websiteHost}</span>, call, email, or open GitHub.
            </p>
          </div>
        )}

        {/* Phone Capability & Action Controls */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {showNfcControls && (
            <button
              type="button"
              onClick={() => setNfcEnabled((v) => !v)}
              className={cn(
                "flex items-center justify-between gap-3 px-3.5 py-2.5 border font-mono text-xs transition-colors cursor-pointer rounded-none",
                nfcEnabled
                  ? "border-accent/70 bg-accent/10 text-foreground"
                  : "border-rule-strong bg-surface text-slate-400 hover:text-foreground"
              )}
            >
              <span>Phone NFC</span>
              <span className={cn("text-[10px] uppercase tracking-wider", nfcEnabled ? "text-accent" : "text-slate-500")}>
                {nfcEnabled ? "Enabled" : "Disabled"}
              </span>
            </button>
          )}

          {showQrControls && (
            <button
              type="button"
              onClick={inCamera ? triggerQrScan : openCamera}
              disabled={busy}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 border border-rule-strong bg-surface font-mono text-xs text-foreground hover:border-accent hover:bg-surface-hover transition-colors cursor-pointer disabled:opacity-40 rounded-none"
            >
              <span>{inCamera ? "Decode QR Now" : "Scan Printed QR"}</span>
              <span className="text-[10px] uppercase tracking-wider text-accent">Camera ↗</span>
            </button>
          )}
        </div>

        {/* Encoded Payload Readout */}
        <div className="mt-4 border border-rule bg-surface/50 p-3 font-mono text-[11px] space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-slate-500 shrink-0 text-[10px]">QR URI</span>
            <span className="text-slate-300 truncate">{qrPayload}</span>
          </div>
          <div className="flex items-baseline justify-between gap-3 border-t border-rule pt-1.5">
            <span className="text-slate-500 shrink-0 text-[10px]">NFC NDEF</span>
            <span className="text-slate-300 truncate">
              {cardType === "calling-card"
                ? `text/vcard · ${CONTACT.name}`
                : `application/vnd.wfa.wsc · ${ssid}`}
            </span>
          </div>
        </div>

        {/* Activity Log */}
        <div className="mt-5 border-t border-rule">
          <p className="pt-3 font-mono text-xs text-slate-400">Activity log</p>
          {log.length === 0 ? (
            <p className="py-3 text-sm text-slate-500">
              Nothing yet. Drag the card onto the phone for NFC, or open the QR scanner.
            </p>
          ) : (
            <ol className="mt-1">
              {log.map((entry) => (
                <li
                  key={entry.id}
                  className="rfid-log-row grid grid-cols-[auto_1fr_auto] gap-3 py-2 border-b border-rule font-mono text-xs"
                >
                  <span className="text-slate-500">{entry.at}</span>
                  <span className="text-slate-300 truncate">{entry.detail}</span>
                  <span
                    className={
                      entry.tone === "ok"
                        ? "text-[var(--rfid-ok)]"
                        : entry.tone === "warn"
                          ? "text-accent"
                          : "text-slate-400"
                    }
                  >
                    {entry.method}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>

        <p className="mt-4 text-xs text-slate-500">{NOTE}</p>
      </div>

      <DragCardGhost
        drag={drag}
        cardType={cardType}
        ssid={ssid}
        security={security}
        nfcEnabled={nfcEnabled}
        inCamera={inCamera}
      />
    </div>
  );
}
