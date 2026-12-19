"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

// An illustration of how the access control system behaves. The cards, UIDs and log are made up for the
// demo and only record what the visitor does here; nothing talks to real hardware.
type Card = { id: string; label: string; holder: string; uid: string; allowed: boolean };
type Remote = "Website" | "Mobile app";
type Phase = "idle" | "reading" | "granted" | "denied";
type DragStatus = "none" | "dragging" | "over";
type DragState = { card: Card; x: number; y: number; active: boolean; over: boolean };
type LogEntry = { id: number; at: string; who: string; how: string; result: "GRANTED" | "DENIED" | "LOCKED" };

const CARDS: Card[] = [
  { id: "staff", label: "Registered card", holder: "Demo staff", uid: "04 A3 1F 9C", allowed: true },
  { id: "unknown", label: "Unregistered card", holder: "Unknown", uid: "7B 0E 52 D1", allowed: false },
];

const READ_MS = 700;
const HOLD_MS = 2600; // How long a card unlock or a denial stays up
const REMOTE_HOLD_MS = 6000; // A remote unlock stays open longer, or until locked again
const MAX_LOG = 6;
const DRAG_THRESHOLD = 5; // Pixels moved before a press becomes a drag
const DROP_PADDING = 16; // Extra hit area around the scanner for forgiving drops

const timeNow = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

function screenText(phase: Phase, card?: Card, remote?: Remote, dragStatus: DragStatus = "none"): [string, string] {
  if (phase === "reading") return ["READING…", "13.56 MHz"];
  if (phase === "granted" && remote) return ["REMOTE UNLOCK", `via ${remote.toLowerCase()}`];
  if (phase === "granted") return ["ACCESS GRANTED", `UID ${card?.uid}`];
  if (phase === "denied") return ["ACCESS DENIED", `UID ${card?.uid}`];
  if (dragStatus === "over") return ["DROP TO SCAN", "13.56 MHz READY"];
  if (dragStatus === "dragging") return ["DRAG CARD", "TO SCANNER"];
  return ["DRAG OR TAP", "DOOR LOCKED"];
}

// One door's state: what the reader is doing, who opened it and the log of what happened
function useAccess() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [card, setCard] = useState<Card | undefined>();
  const [remote, setRemote] = useState<Remote | undefined>();
  const [log, setLog] = useState<LogEntry[]>([]);
  const timers = useRef<number[]>([]);
  const nextId = useRef(0);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const record = (who: string, how: string, result: LogEntry["result"]) =>
    setLog((list) => [{ id: nextId.current++, at: timeNow(), who, how, result }, ...list].slice(0, MAX_LOG));
  const reset = () => {
    setPhase("idle");
    setCard(undefined);
    setRemote(undefined);
  };

  const tap = (next: Card) => {
    if (phase !== "idle") return;
    clearTimers();
    setCard(next);
    setRemote(undefined);
    setPhase("reading");
    timers.current.push(
      window.setTimeout(() => {
        setPhase(next.allowed ? "granted" : "denied");
        record(`${next.uid} · ${next.holder}`, "Card", next.allowed ? "GRANTED" : "DENIED");
      }, READ_MS),
      window.setTimeout(reset, READ_MS + HOLD_MS)
    );
  };

  const unlockRemotely = (from: Remote) => {
    if (phase === "reading") return;
    clearTimers();
    setCard(undefined);
    setRemote(from);
    setPhase("granted");
    record("Demo admin", from, "GRANTED");
    timers.current.push(window.setTimeout(reset, REMOTE_HOLD_MS));
  };

  const lockRemotely = (from: Remote) => {
    clearTimers();
    reset();
    record("Demo admin", from, "LOCKED");
  };

  return { phase, card, remote, log, tap, unlockRemotely, lockRemotely, unlocked: phase === "granted", busy: phase === "reading" || phase === "denied" };
}
type Access = ReturnType<typeof useAccess>;

const resultColor = (result: LogEntry["result"]) =>
  result === "GRANTED" ? "text-[var(--rfid-ok)]" : result === "DENIED" ? "text-[var(--rfid-bad)]" : "text-slate-300";

// Pointer-based drag-and-drop so cards can be dragged smoothly onto the scanner with mouse or touch
function useCardDrag(access: Access, scannerRef: React.RefObject<HTMLDivElement | null>) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const suppressClick = useRef(false);
  const accessRef = useRef(access);
  accessRef.current = access;

  const isOverScanner = (x: number, y: number) => {
    const el = scannerRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return (
      x >= rect.left - DROP_PADDING &&
      x <= rect.right + DROP_PADDING &&
      y >= rect.top - DROP_PADDING &&
      y <= rect.bottom + DROP_PADDING
    );
  };

  const startDrag = (card: Card) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || accessRef.current.phase !== "idle") return;
    const startX = e.clientX;
    const startY = e.clientY;
    let active = false;
    let over = false;
    suppressClick.current = false;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!active && Math.hypot(dx, dy) >= DRAG_THRESHOLD) {
        active = true;
        suppressClick.current = true;
      }
      if (!active) return;
      over = isOverScanner(ev.clientX, ev.clientY);
      setDrag({ card, x: ev.clientX, y: ev.clientY, active: true, over });
    };

    const cleanup = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };

    const onUp = (ev: PointerEvent) => {
      cleanup();
      if (active) {
        const droppedOnScanner = isOverScanner(ev.clientX, ev.clientY);
        setDrag(null);
        if (droppedOnScanner) {
          accessRef.current.tap(card);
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

  const handleClick = (card: Card) => () => {
    if (suppressClick.current) return;
    accessRef.current.tap(card);
  };

  const status: DragStatus = drag?.active ? (drag.over ? "over" : "dragging") : "none";

  return { drag, status, startDrag, handleClick };
}
type CardDrag = ReturnType<typeof useCardDrag>;

// Floating card that follows the cursor/finger while dragging
function DragGhost({ drag }: { drag: DragState | null }) {
  if (!drag?.active || typeof document === "undefined") return null;
  const { card, x, y, over } = drag;
  return createPortal(
    <div
      aria-hidden
      className={cn(
        "rfid-card rfid-drag-ghost w-[184px] text-left",
        card.allowed ? "rfid-card-ok" : "rfid-card-bad",
        over && "rfid-drag-ghost-over"
      )}
      style={{
        transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${over ? "0deg" : "-5deg"}) scale(${over ? 0.94 : 1.04})`,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="rfid-chip" />
        <span className={cn("font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 border", over ? "border-accent bg-accent/20 text-accent" : "border-white/20 text-white/70")}>
          {over ? "Drop to scan" : "Dragging"}
        </span>
      </div>
      <span className="block mt-5 text-sm font-semibold">{card.label}</span>
      <span className="block mt-0.5 font-mono text-[11px] opacity-75">UID {card.uid}</span>
    </div>,
    document.body
  );
}

// The wall: a reader beside the door it guards
function Wall({
  access,
  scannerRef,
  dragStatus = "none",
}: {
  access: Access;
  scannerRef?: React.RefObject<HTMLDivElement | null>;
  dragStatus?: DragStatus;
}) {
  const { phase, card, remote, log } = access;
  const [line1, line2] = screenText(phase, card, remote, dragStatus);
  return (
    <div
      className="rfid-wall relative flex items-end justify-center gap-6 sm:gap-10 px-4 pt-8 pb-0"
      data-phase={phase}
      data-remote={remote ? "" : undefined}
      data-drag={dragStatus !== "none" ? dragStatus : undefined}
    >
      <div ref={scannerRef} className="rfid-reader relative w-[150px] sm:w-[170px] shrink-0 mb-16">
        <span aria-hidden className="rfid-led" />
        <div className="rfid-screen" aria-live="polite">
          <p className="rfid-screen-main">{line1}</p>
          <p className="rfid-screen-sub">{line2}</p>
        </div>
        <div aria-hidden className="rfid-pad">
          <span className="rfid-wave" />
          <span className="rfid-wave" />
          <span className="rfid-wave" />
          <svg viewBox="0 0 24 24" className="rfid-pad-icon" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M8.5 8.5a5 5 0 0 1 0 7" />
            <path d="M11.5 6a8.5 8.5 0 0 1 0 12" />
            <path d="M5.5 11a1.5 1.5 0 0 1 0 2" />
          </svg>
          {dragStatus !== "none" && phase === "idle" && (
            <span className="rfid-drop-hint font-mono text-[9px] uppercase tracking-wider">
              {dragStatus === "over" ? "Release" : "Drop here"}
            </span>
          )}
          {card && (
            <span key={`${card.id}-${log.length}`} className={cn("rfid-tapped", card.allowed ? "rfid-card-ok" : "rfid-card-bad")}>
              <span className="rfid-chip" />
            </span>
          )}
        </div>
        <span aria-hidden className="rfid-cable" />
        {/* A remote command arrives over the network rather than from the pad */}
        {remote && <span key={`signal-${log.length}`} aria-hidden className="rfid-signal" />}
      </div>

      <div aria-hidden className="rfid-door">
        <span className="rfid-door-leaf">
          <span className="rfid-handle" />
        </span>
        <span className="rfid-lock">
          <span className="rfid-bolt" />
        </span>
      </div>
    </div>
  );
}

function CardPicker({ access, cardDrag }: { access: Access; cardDrag: CardDrag }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-3">
      {CARDS.map((c) => {
        const isDraggingThis = cardDrag.drag?.active && cardDrag.drag.card.id === c.id;
        return (
          <button
            key={c.id}
            type="button"
            onPointerDown={cardDrag.startDrag(c)}
            onClick={cardDrag.handleClick(c)}
            disabled={access.phase !== "idle"}
            className={cn(
              "rfid-card group text-left",
              c.allowed ? "rfid-card-ok" : "rfid-card-bad",
              isDraggingThis && "rfid-card-dragging"
            )}
          >
            <span className="flex items-start justify-between gap-2">
              <span aria-hidden className="rfid-chip" />
              <span aria-hidden className="font-mono text-[9px] uppercase tracking-wider opacity-60 group-hover:opacity-100 transition-opacity">
                Drag ↗
              </span>
            </span>
            <span className="block mt-6 text-sm font-semibold">{c.label}</span>
            <span className="block mt-0.5 font-mono text-[11px] opacity-75">UID {c.uid}</span>
          </button>
        );
      })}
    </div>
  );
}

function Status({ unlocked }: { unlocked: boolean }) {
  return (
    <p className={cn("mt-1 flex items-center gap-1.5 font-mono text-[10px]", unlocked ? "text-[var(--rfid-ok)]" : "text-slate-400")}>
      <span className={cn("inline-block w-1.5 h-1.5 rounded-full", unlocked ? "bg-[var(--rfid-ok)]" : "bg-slate-500")} />
      {unlocked ? "Unlocked" : "Locked"}
    </p>
  );
}

function LockIcon({ unlocked, className = "w-4 h-4" }: { unlocked: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" strokeLinejoin="miter" aria-hidden>
      <rect x="5" y="11" width="14" height="10" />
      <path d={unlocked ? "M8 11V7a4 4 0 0 1 7.5-2" : "M8 11V7a4 4 0 0 1 8 0v4"} />
    </svg>
  );
}

// A real-looking mobile security app inside a smartphone bezel (used in floating popup & Mobile App tab)
function MobileAppScreen({ access }: { access: Access }) {
  const { unlocked, busy, log } = access;
  const [tab, setTab] = useState<"door" | "logs">("door");
  const lastEvent = log[0];

  return (
    <div className="rfid-phone-device mx-auto w-[252px] select-none">
      {/* Side hardware buttons */}
      <span aria-hidden className="rfid-phone-btn-l1" />
      <span aria-hidden className="rfid-phone-btn-l2" />
      <span aria-hidden className="rfid-phone-btn-r" />

      <div className="rfid-phone-screen flex flex-col">
        {/* Status bar + Dynamic Island */}
        <div className="relative flex items-center justify-between px-4 pt-2.5 pb-1.5 font-mono text-[9px] text-slate-300">
          <span>9:41</span>
          <span aria-hidden className="rfid-phone-island" />
          <span className="flex items-center gap-1.5" aria-hidden>
            {/* Signal bars */}
            <svg viewBox="0 0 14 10" className="w-3 h-2.5 fill-current">
              <rect x="0" y="7" width="2" height="3" />
              <rect x="3.5" y="5" width="2" height="5" />
              <rect x="7" y="2.5" width="2" height="7.5" />
              <rect x="10.5" y="0" width="2" height="10" />
            </svg>
            {/* Battery */}
            <span className="inline-flex items-center w-4 h-2 border border-current p-[1px]">
              <span className="block w-full h-full bg-current" />
            </span>
          </span>
        </div>

        {/* App Top Bar */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-rule/80">
          <div>
            <p className="text-[11px] font-semibold tracking-tight text-foreground leading-none">AccessOS</p>
            <p className="mt-0.5 font-mono text-[9px] text-slate-400">Main Entrance · D1</p>
          </div>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-[var(--rfid-ok)]/50 bg-[var(--rfid-ok)]/10 font-mono text-[8px] uppercase tracking-wider text-[var(--rfid-ok)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--rfid-ok)]" />
            Live
          </span>
        </div>

        {/* App Body */}
        {tab === "door" ? (
          <div className="flex-1 flex flex-col items-center justify-between px-4 py-4 text-center">
            <div className="w-full flex items-center justify-between font-mono text-[9px] text-slate-400">
              <span>DOOR 01</span>
              <span className={unlocked ? "text-[var(--rfid-ok)]" : "text-slate-400"}>
                {unlocked ? "UNLOCKED" : "LOCKED"}
              </span>
            </div>

            <div className="my-2 flex flex-col items-center">
              <button
                type="button"
                onClick={() => (unlocked ? access.lockRemotely("Mobile app") : access.unlockRemotely("Mobile app"))}
                disabled={busy}
                aria-label={unlocked ? "Lock door" : "Unlock door"}
                className={cn("rfid-phone-dial cursor-pointer", unlocked && "rfid-phone-dial-open")}
              >
                <LockIcon unlocked={unlocked} className="w-8 h-8" />
              </button>
              <p className={cn("mt-3 font-mono text-[10px] uppercase tracking-wider font-semibold", unlocked ? "text-[var(--rfid-ok)]" : "text-foreground")}>
                {unlocked ? "Tap to lock" : "Tap to unlock"}
              </p>
              <p className="mt-0.5 font-mono text-[9px] text-slate-500">
                {unlocked ? "Auto-relock active" : "Encrypted BLE / Cloud"}
              </p>
            </div>

            {/* Latest Event Pill */}
            <div className="w-full border border-rule bg-background/60 px-2.5 py-2 text-left">
              <p className="font-mono text-[8px] uppercase tracking-wider text-slate-500">Last Activity</p>
              {lastEvent ? (
                <div className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[9px]">
                  <span className="text-slate-300 truncate">{lastEvent.how}</span>
                  <span className={resultColor(lastEvent.result)}>{lastEvent.result}</span>
                </div>
              ) : (
                <p className="mt-0.5 font-mono text-[9px] text-slate-500">No recent activity</p>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 px-3.5 py-3 overflow-y-auto max-h-[238px]">
            <p className="font-mono text-[9px] uppercase tracking-wider text-slate-400 mb-2">Recent Access Log</p>
            {log.length === 0 ? (
              <p className="py-8 text-center font-mono text-[10px] text-slate-500">No events recorded yet.</p>
            ) : (
              <ol className="space-y-1.5">
                {log.map((entry) => (
                  <li key={entry.id} className="rfid-log-row border border-rule bg-background/60 px-2.5 py-1.5 font-mono text-[9px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-300 truncate">{entry.how}</span>
                      <span className={resultColor(entry.result)}>{entry.result}</span>
                    </div>
                    <p className="mt-0.5 text-[8px] text-slate-500">{entry.at} · {entry.who}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {/* Mobile Bottom Tab Bar */}
        <div className="grid grid-cols-2 border-t border-rule/80 bg-background/70">
          <button
            type="button"
            onClick={() => setTab("door")}
            className={cn(
              "py-2 flex flex-col items-center gap-0.5 font-mono text-[9px] uppercase tracking-wider transition-colors cursor-pointer",
              tab === "door" ? "text-accent" : "text-slate-500 hover:text-slate-300"
            )}
          >
            <LockIcon unlocked={unlocked} className="w-3.5 h-3.5" />
            <span>Door</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("logs")}
            className={cn(
              "py-2 flex flex-col items-center gap-0.5 font-mono text-[9px] uppercase tracking-wider border-l border-rule/80 transition-colors cursor-pointer",
              tab === "logs" ? "text-accent" : "text-slate-500 hover:text-slate-300"
            )}
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="14" y2="17" />
            </svg>
            <span>Logs ({log.length})</span>
          </button>
        </div>

        {/* Home Gesture Indicator */}
        <div className="py-1.5 flex justify-center bg-background/70">
          <span aria-hidden className="w-20 h-1 rounded-full bg-slate-500/50" />
        </div>
      </div>
    </div>
  );
}

// A realistic desktop web browser dashboard for the RFID access system (used inline & as a frameless floating window)
function WebAppWindow({
  access,
  onDragStart,
  onClose,
}: {
  access: Access;
  onDragStart?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onClose?: () => void;
}) {
  const { unlocked, busy, log } = access;

  return (
    <div className="border border-rule-strong bg-[var(--exhibit-mat)] shadow-[0_28px_60px_-16px_rgb(0_0_0_/_0.85)] overflow-hidden">
      {/* Browser Window Chrome (draggable when floating) */}
      <div
        onPointerDown={onDragStart}
        className={cn(
          "flex items-center gap-2.5 px-3 py-2 border-b border-rule bg-surface select-none",
          onDragStart && "cursor-grab active:cursor-grabbing"
        )}
      >
        <span aria-hidden className="rfid-remote-dots shrink-0">
          <span /><span /><span />
        </span>

        <div className="min-w-0 flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1 border border-rule bg-background/80 font-mono text-[10px] text-slate-400">
          <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 shrink-0 text-[var(--rfid-ok)]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <rect x="3.5" y="7" width="9" height="6.5" />
            <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
          </svg>
          <span className="truncate">https://access.local/doors/main</span>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close web console"
            className="shrink-0 w-6 h-6 grid place-items-center border border-rule bg-background/60 font-mono text-xs text-slate-400 hover:border-accent hover:text-foreground transition-colors cursor-pointer"
          >
            ×
          </button>
        )}
      </div>

      {/* Web App Top Nav Bar */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-rule bg-background/60">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold tracking-tight text-foreground">AccessOS</span>
          <span className="px-1.5 py-0.5 border border-rule font-mono text-[9px] text-slate-400">CONSOLE</span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-wider">
          <span className="inline-flex items-center gap-1.5 text-[var(--rfid-ok)]">
            <span className="w-1.5 h-1.5 bg-[var(--rfid-ok)]" />
            WS Online
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-400">1 Door</span>
        </div>
      </div>

      {/* Main Dashboard Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] divide-y sm:divide-y-0 sm:divide-x divide-rule">
        {/* Door Control Panel */}
        <div className="p-4 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-wider text-slate-500">Door 01 · Entrance</p>
                <p className="mt-1 text-base font-semibold text-foreground leading-tight">Main Door</p>
              </div>
              <span
                className={cn(
                  "shrink-0 w-9 h-9 grid place-items-center border transition-colors",
                  unlocked
                    ? "border-[var(--rfid-ok)]/60 bg-[var(--rfid-ok)]/12 text-[var(--rfid-ok)]"
                    : "border-rule-strong bg-surface text-slate-400"
                )}
              >
                <LockIcon unlocked={unlocked} className="w-4 h-4" />
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-rule pt-3 font-mono text-[9px]">
              <div>
                <p className="text-slate-500 uppercase">Status</p>
                <p className={cn("mt-0.5 font-semibold", unlocked ? "text-[var(--rfid-ok)]" : "text-slate-300")}>
                  {unlocked ? "UNLOCKED" : "LOCKED"}
                </p>
              </div>
              <div>
                <p className="text-slate-500 uppercase">Relay</p>
                <p className="mt-0.5 text-slate-300">{unlocked ? "RELEASED" : "ENGAGED"}</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => (unlocked ? access.lockRemotely("Website") : access.unlockRemotely("Website"))}
            disabled={busy}
            className={cn(
              "rfid-remote-btn inline-flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-wider cursor-pointer",
              unlocked && "rfid-remote-btn-lock"
            )}
          >
            <LockIcon unlocked={!unlocked} className="w-3.5 h-3.5" />
            <span>{unlocked ? "Lock door" : "Unlock door"}</span>
          </button>
        </div>

        {/* Live Event Feed */}
        <div className="p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-rule">
            <p className="font-mono text-[9px] uppercase tracking-wider text-slate-400">Live Event Log</p>
            <span className="font-mono text-[9px] text-slate-500">{log.length} events</span>
          </div>

          {log.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-6">
              <p className="font-mono text-[10px] text-slate-500">Waiting for door events…</p>
            </div>
          ) : (
            <ol className="mt-1 divide-y divide-rule">
              {log.slice(0, 4).map((entry) => (
                <li key={entry.id} className="rfid-log-row py-1.5 flex items-center justify-between gap-2 font-mono text-[10px]">
                  <span className="min-w-0 truncate text-slate-400">
                    <span className="text-slate-500">{entry.at}</span> · {entry.how}
                  </span>
                  <span className={cn("shrink-0 font-semibold", resultColor(entry.result))}>{entry.result}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {/* Footer Status Strip */}
      <div className="flex items-center justify-between gap-3 px-4 py-1.5 border-t border-rule bg-surface/70 font-mono text-[9px] text-slate-500">
        <span>NODE: ESP32-MAIN-01</span>
        <span>13.56 MHz · TLS 1.3</span>
      </div>
    </div>
  );
}

// A remote control for the door, drawn as either a small browser window or a phone.
// `large` is the roomier version used when a remote is shown as a feature of its own.
function RemoteControl({ kind, access, large = false }: { kind: Remote; access: Access; large?: boolean }) {
  const phone = kind === "Mobile app";

  if (phone && large) {
    return <MobileAppScreen access={access} />;
  }
  if (!phone && large) {
    return <WebAppWindow access={access} />;
  }

  const { unlocked, busy } = access;
  const activeFromHere = unlocked && access.remote === kind;
  const button = (
    <button
      type="button"
      onClick={() => (unlocked ? access.lockRemotely(kind) : access.unlockRemotely(kind))}
      disabled={busy}
      className={cn(
        "rfid-remote-btn mt-4 inline-flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-wider cursor-pointer",
        unlocked && "rfid-remote-btn-lock"
      )}
    >
      <LockIcon unlocked={!unlocked} className="w-3.5 h-3.5" />
      <span>{unlocked ? "Lock door" : "Unlock door"}</span>
    </button>
  );

  return (
    <div
      className={cn(
        "rfid-remote flex flex-col",
        phone ? "rfid-remote-mobile" : "rfid-remote-web",
        activeFromHere && "rfid-remote-active"
      )}
    >
      {phone ? (
        <span aria-hidden className="rfid-remote-bar justify-between">
          <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider text-slate-400">
            <span className={cn("inline-block w-1.5 h-1.5", unlocked ? "bg-[var(--rfid-ok)]" : "bg-accent/70")} />
            Mobile App
          </span>
          <span className="font-mono text-[9px] text-slate-500">4G · LIVE</span>
        </span>
      ) : (
        <span aria-hidden className="rfid-remote-bar">
          <span className="rfid-remote-dots"><span /><span /><span /></span>
          <span className="rfid-remote-url">access.local/main</span>
        </span>
      )}
      <div className="rfid-remote-body flex-1 flex flex-col">
        <div className="flex-1 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                {phone ? "App Control" : "Web Dashboard"}
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">Main door</p>
              <Status unlocked={unlocked} />
            </div>
            <span
              className={cn(
                "shrink-0 w-9 h-9 grid place-items-center border transition-colors",
                unlocked
                  ? "border-[var(--rfid-ok)]/60 bg-[var(--rfid-ok)]/10 text-[var(--rfid-ok)]"
                  : "border-rule-strong bg-background/60 text-slate-400"
              )}
            >
              <LockIcon unlocked={unlocked} className="w-4 h-4" />
            </span>
          </div>
          {button}
        </div>
      </div>
    </div>
  );
}

function AccessLog({ log, empty }: { log: LogEntry[]; empty: string }) {
  return (
    <div className="mt-6 border-t border-rule">
      <p className="pt-3 font-mono text-xs text-slate-400">Access log</p>
      {log.length === 0 ? (
        <p className="py-3 text-sm text-slate-500">{empty}</p>
      ) : (
        <ol className="mt-1">
          {log.map((entry) => (
            <li key={entry.id} className="rfid-log-row grid grid-cols-[auto_1fr_auto] gap-3 py-2 border-b border-rule font-mono text-xs">
              <span className="text-slate-500">{entry.at}</span>
              <span className="text-slate-300 truncate">{entry.how} · {entry.who}</span>
              <span className={resultColor(entry.result)}>{entry.result}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

const NOTE = "An illustration of how the system responds. The cards, accounts and log are demo data.";

function DeviceIcon({ kind, className = "w-4 h-4" }: { kind: Remote; className?: string }) {
  if (kind === "Mobile app") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square" strokeLinejoin="miter" aria-hidden>
        <rect x="6" y="2.5" width="12" height="19" />
        <line x1="10" y1="18" x2="14" y2="18" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square" strokeLinejoin="miter" aria-hidden>
      <rect x="2.5" y="4" width="19" height="13" />
      <line x1="8" y1="20" x2="16" y2="20" />
      <line x1="12" y1="17" x2="12" y2="20" />
    </svg>
  );
}

// Floating remote device popup (draggable, frameless, non-blocking so the door stays visible)
function FloatingRemote({
  kind,
  access,
  onClose,
}: {
  kind: Remote;
  access: Access;
  onClose: () => void;
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const startMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    const startX = e.clientX - offset.x;
    const startY = e.clientY - offset.y;

    const onMove = (ev: PointerEvent) => {
      setOffset({ x: ev.clientX - startX, y: ev.clientY - startY });
    };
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

  const isPhone = kind === "Mobile app";

  if (isPhone) {
    return createPortal(
      <div
        role="dialog"
        aria-label="Mobile app remote controller"
        onPointerDown={startMove}
        className="room-rfid rfid-float-bare cursor-grab active:cursor-grabbing"
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close mobile phone"
          className="absolute -top-2.5 -right-2.5 z-10 w-7 h-7 grid place-items-center border border-rule-strong bg-surface font-mono text-sm text-slate-300 hover:border-accent hover:text-foreground transition-colors cursor-pointer"
        >
          ×
        </button>
        <MobileAppScreen access={access} />
      </div>,
      document.body
    );
  }

  return createPortal(
    <div
      role="dialog"
      aria-label="Web dashboard remote controller"
      className="room-rfid rfid-float-bare w-[min(500px,calc(100vw-2rem))]"
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
      }}
    >
      <WebAppWindow access={access} onDragStart={startMove} onClose={onClose} />
    </div>,
    document.body
  );
}

// The whole system in one scene: cards and a device launcher that floats Web or Mobile remote controls
export default function RfidReader() {
  const access = useAccess();
  const scannerRef = useRef<HTMLDivElement | null>(null);
  const cardDrag = useCardDrag(access, scannerRef);
  const [floatingDevice, setFloatingDevice] = useState<Remote | null>(null);

  const toggleDevice = (kind: Remote) => {
    setFloatingDevice((current) => (current === kind ? null : kind));
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 md:gap-10 items-start">
      <Wall access={access} scannerRef={scannerRef} dragStatus={cardDrag.status} />

      <div className="min-w-0">
        <p className="font-mono text-xs text-slate-400">Drag a card onto the scanner (or click to tap)</p>
        <CardPicker access={access} cardDrag={cardDrag} />

        <div className="mt-6 flex items-center justify-between gap-2">
          <p className="font-mono text-xs text-slate-400">Or open and close it remotely</p>
          <span className="font-mono text-[10px] text-slate-500">
            {floatingDevice ? `${floatingDevice} floating` : "Select a device"}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          {(
            [
              { kind: "Website" as Remote, title: "Web Dashboard", sub: "Browser console & live log" },
              { kind: "Mobile app" as Remote, title: "Mobile App", sub: "Touch lock controller" },
            ]
          ).map(({ kind, title, sub }) => {
            const open = floatingDevice === kind;
            return (
              <button
                key={kind}
                type="button"
                onClick={() => toggleDevice(kind)}
                aria-expanded={open}
                className={cn(
                  "group flex flex-col justify-between gap-3 p-3.5 text-left border transition-colors cursor-pointer rounded-none",
                  open
                    ? "border-accent bg-accent/12 text-foreground"
                    : "border-rule-strong bg-surface hover:border-accent/70 hover:bg-surface-hover text-foreground"
                )}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span
                    className={cn(
                      "w-8 h-8 grid place-items-center border transition-colors",
                      open
                        ? "border-accent bg-accent/15 text-accent"
                        : "border-rule-strong bg-background/60 text-slate-400 group-hover:text-accent"
                    )}
                  >
                    <DeviceIcon kind={kind} />
                  </span>
                  <span
                    className={cn(
                      "font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 border",
                      open
                        ? "border-accent bg-accent/15 text-accent"
                        : "border-rule text-slate-400 group-hover:text-foreground"
                    )}
                  >
                    {open ? "Open" : "Launch ↗"}
                  </span>
                </div>
                <div>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="block mt-0.5 font-mono text-[10px] text-slate-400">{sub}</span>
                </div>
              </button>
            );
          })}
        </div>

        <AccessLog log={access.log} empty="Nothing yet. Drag a card onto the scanner or launch a remote device." />
        <p className="mt-4 text-xs text-slate-500">{NOTE}</p>
      </div>

      <DragGhost drag={cardDrag.drag} />
      {floatingDevice && (
        <FloatingRemote
          kind={floatingDevice}
          access={access}
          onClose={() => setFloatingDevice(null)}
        />
      )}
    </div>
  );
}

export type RfidFeatureKind = "card" | "website" | "mobile" | "emergency";

const DOORS = ["Door 1", "Door 2", "Door 3"];
type EmergencyEntry = { id: number; at: string; how: string; result: "ALL OPEN" | "ALL LOCKED" };

// Emergency: one switch releases every door at once; in the demo they stay open until reset
function EmergencyDemo() {
  const [armed, setArmed] = useState(false); // The safety cover is lifted
  const [active, setActive] = useState(false);
  const [log, setLog] = useState<EmergencyEntry[]>([]);
  const nextId = useRef(0);
  const record = (how: string, result: EmergencyEntry["result"]) =>
    setLog((list) => [{ id: nextId.current++, at: timeNow(), how, result }, ...list].slice(0, MAX_LOG));

  const trigger = () => {
    setActive(true);
    setArmed(false);
    record("Emergency release · Demo admin", "ALL OPEN");
  };
  const restore = () => {
    setActive(false);
    record("Reset · Demo admin", "ALL LOCKED");
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 md:gap-10 items-start">
      <div className="rfid-wall rfid-wall-emergency relative px-4 pt-6 pb-0" data-emergency={active ? "" : undefined}>
        <div className="flex items-center justify-center gap-2 mb-6" aria-live="polite">
          <span aria-hidden className="rfid-alarm" />
          <p className={cn("font-mono text-[11px] tracking-wide", active ? "text-[var(--rfid-bad)]" : "text-slate-500")}>
            {active ? "EMERGENCY · ALL DOORS OPEN" : "NORMAL · ALL DOORS LOCKED"}
          </p>
        </div>
        <div className="flex items-end justify-center gap-3 sm:gap-6">
          {DOORS.map((name, d) => (
            <div key={name} className="flex flex-col items-center" data-phase={active ? "granted" : "idle"}>
              <div aria-hidden className="rfid-door rfid-door-sm" style={{ "--d": d } as React.CSSProperties}>
                <span className="rfid-door-leaf">
                  <span className="rfid-handle" />
                </span>
                <span className="rfid-lock">
                  <span className="rfid-bolt" />
                </span>
              </div>
              <p className="rfid-door-name font-mono text-[10px] text-slate-500">{name}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="min-w-0">
        <p className="font-mono text-xs text-slate-400">Release every door at once</p>
        <div className="rfid-estop mt-3">
          {active ? (
            <>
              <p className="text-sm text-foreground">All doors are open.</p>
              <button type="button" onClick={restore} className="rfid-remote-btn rfid-remote-btn-lock mt-4">
                Reset and lock all doors
              </button>
            </>
          ) : (
            <div className="flex items-center gap-5">
              <div className="rfid-estop-housing">
                <button
                  type="button"
                  onClick={trigger}
                  disabled={!armed}
                  aria-label="Open all doors"
                  className="rfid-estop-btn"
                >
                  <span aria-hidden>OPEN<br />ALL</span>
                </button>
                <span aria-hidden className={cn("rfid-estop-cover", armed && "rfid-estop-cover-up")} />
              </div>
              <div className="min-w-0">
                <p className="text-sm text-foreground">{armed ? "Cover lifted. Press the button." : "The button sits under a safety cover."}</p>
                <button type="button" onClick={() => setArmed((a) => !a)} className="mt-3 ink-link text-sm">
                  {armed ? "Close the cover" : "Lift the cover"}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 border-t border-rule">
          <p className="pt-3 font-mono text-xs text-slate-400">Access log</p>
          {log.length === 0 ? (
            <p className="py-3 text-sm text-slate-500">Nothing yet. Lift the cover and press the button.</p>
          ) : (
            <ol className="mt-1">
              {log.map((entry) => (
                <li key={entry.id} className="rfid-log-row grid grid-cols-[auto_1fr_auto] gap-3 py-2 border-b border-rule font-mono text-xs">
                  <span className="text-slate-500">{entry.at}</span>
                  <span className="text-slate-300 truncate">{entry.how}</span>
                  <span className={entry.result === "ALL OPEN" ? "text-[var(--rfid-bad)]" : "text-slate-300"}>{entry.result}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <p className="mt-4 text-xs text-slate-500">{NOTE}</p>
      </div>
    </div>
  );
}

// One feature on its own: its own door, with only the control that feature is about
export function RfidFeature({ kind }: { kind: RfidFeatureKind }) {
  if (kind === "emergency") return <EmergencyDemo />;
  return <SingleDoorFeature kind={kind} />;
}

function SingleDoorFeature({ kind }: { kind: Exclude<RfidFeatureKind, "emergency"> }) {
  const access = useAccess();
  const scannerRef = useRef<HTMLDivElement | null>(null);
  const cardDrag = useCardDrag(access, scannerRef);
  const prompt =
    kind === "card"
      ? "Drag a card onto the scanner (or click to tap)"
      : kind === "website"
        ? "Open and close the door from the dashboard"
        : "Open and close the door from the app";

  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 md:gap-10 items-start">
      <Wall access={access} scannerRef={kind === "card" ? scannerRef : undefined} dragStatus={kind === "card" ? cardDrag.status : "none"} />

      <div className="min-w-0">
        <p className="font-mono text-xs text-slate-400">{prompt}</p>
        {kind === "card" && <CardPicker access={access} cardDrag={cardDrag} />}
        {kind === "website" && (
          <div className="mt-3">
            <RemoteControl kind="Website" access={access} large />
          </div>
        )}
        {kind === "mobile" && (
          <div className="mt-3 flex justify-center md:justify-start">
            <RemoteControl kind="Mobile app" access={access} large />
          </div>
        )}

        <AccessLog
          log={access.log}
          empty={kind === "card" ? "Nothing yet. Drag a card onto the scanner." : kind === "website" ? "Nothing yet. Use the dashboard." : "Nothing yet. Use the app."}
        />
        <p className="mt-4 text-xs text-slate-500">{NOTE}</p>
      </div>

      {kind === "card" && <DragGhost drag={cardDrag.drag} />}
    </div>
  );
}
