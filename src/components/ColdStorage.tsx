"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// An illustration of how the cold storage monitor behaves. The readings are simulated in the browser and
// the range is made up for the demo; nothing talks to a real sensor.
const SET_POINT = -18; // °C the room settles at with the door shut
const WARM_POINT = 2; // where it drifts towards with the door left open
const MAX_OK = -15; // Above this the demo flags the reading
const HISTORY = 40;
const TICK_MS = 1000;
const DETECT_MS = 900; // How long the leak takes to reach the sensor

type Entry = { id: number; at: string; text: string; tone: "ok" | "warn" | "bad" };
export type ColdFeatureKind = "monitor" | "leak" | "both";

const timeNow = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const fmt = (t: number) => `${t < 0 ? "−" : ""}${Math.abs(t).toFixed(1)}°C`;

function useColdRoom() {
  const [temp, setTemp] = useState(SET_POINT);
  const [history, setHistory] = useState<number[]>(() => Array(HISTORY).fill(SET_POINT));
  const [doorOpen, setDoorOpen] = useState(false);
  const [leak, setLeak] = useState<"none" | "leaking" | "alarm">("none");
  const [log, setLog] = useState<Entry[]>([]);
  const nextId = useRef(0);
  const doorRef = useRef(doorOpen);
  const tempRef = useRef(SET_POINT);
  const detectTimer = useRef<number>(undefined);

  const record = (text: string, tone: Entry["tone"]) =>
    setLog((list) => [{ id: nextId.current++, at: timeNow(), text, tone }, ...list].slice(0, 6));

  // The sensor reports once a second; the room drifts towards the set point, or warms with the door open
  useEffect(() => {
    const id = window.setInterval(() => {
      const t = tempRef.current;
      const target = doorRef.current ? WARM_POINT : SET_POINT;
      const next = Math.round((t + (target - t) * 0.12 + (Math.random() - 0.5) * 0.25) * 10) / 10;
      tempRef.current = next;
      setTemp(next);
      setHistory((h) => [...h.slice(1), next]);
    }, TICK_MS);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(detectTimer.current);
    };
  }, []);

  const toggleDoor = () => {
    record(doorOpen ? "Door closed" : "Door left open", doorOpen ? "ok" : "warn");
    doorRef.current = !doorOpen;
    setDoorOpen(!doorOpen);
  };

  const startLeak = () => {
    if (leak !== "none") return;
    setLeak("leaking");
    detectTimer.current = window.setTimeout(() => {
      setLeak("alarm");
      record("Leak detected · alarm on", "bad");
    }, DETECT_MS);
  };

  const resetLeak = () => {
    window.clearTimeout(detectTimer.current);
    setLeak("none");
    record("Leak fixed · alarm reset", "ok");
  };

  return { temp, history, doorOpen, leak, log, toggleDoor, startLeak, resetLeak, warm: temp > MAX_OK };
}
type Cold = ReturnType<typeof useColdRoom>;

const toneColor = (tone: Entry["tone"]) =>
  tone === "bad" ? "text-[var(--rfid-bad)]" : tone === "warn" ? "text-accent" : "text-[var(--rfid-ok)]";

// The room: an insulated door, the sensor unit on the wall, the alarm beacon and a pipe that can leak
function Room({ cold }: { cold: Cold }) {
  const { temp, doorOpen, leak, warm } = cold;
  return (
    <div
      className="rfid-wall cold-wall relative flex flex-col justify-end px-4 pt-14 pb-0"
      data-door={doorOpen ? "open" : "shut"}
      data-leak={leak}
      data-warm={warm ? "" : undefined}
    >
      <div className="relative flex items-end justify-center gap-5 sm:gap-10">
        <div className="mb-16 flex flex-col items-center gap-4">
          <span aria-hidden className="cold-beacon" />
          <div className="cold-unit">
            <p className="font-mono text-[9px] text-slate-400">COLD ROOM 1</p>
            <p className="cold-unit-temp" aria-live="off">{fmt(temp)}</p>
            <p className="cold-unit-status font-mono text-[9px]" aria-live="polite">
              {leak === "alarm" ? "LEAK DETECTED" : warm ? "ABOVE RANGE" : "IN RANGE"}
            </p>
            <span aria-hidden className="cold-unit-signal" />
          </div>
        </div>

        <div aria-hidden className="cold-door-wrap">
          <div className="cold-door">
            <span className="cold-door-leaf">
              <span className="cold-door-handle" />
              <span className="cold-door-frost" />
            </span>
            {doorOpen && <span className="cold-mist" />}
          </div>
          {/* The refrigeration line over the door, the floor leak sensor and, if it leaks, the drips */}
          <span className="cold-pipe">
            <span className="cold-pipe-joint" />
          </span>
          {leak !== "none" && (
            <>
              <span className="cold-drip" />
              <span className="cold-drip" />
              <span className="cold-drip" />
              <span className="cold-puddle" />
            </>
          )}
          <span className="cold-floor-sensor" />
        </div>
      </div>
    </div>
  );
}

function Sparkline({ history }: { history: number[] }) {
  const lo = -24;
  const hi = 6;
  const y = (t: number) => 36 - ((Math.min(hi, Math.max(lo, t)) - lo) / (hi - lo)) * 36;
  const points = history.map((t, i) => `${(i / (history.length - 1)) * 120},${y(t).toFixed(1)}`).join(" ");
  return (
    <svg viewBox="0 0 120 36" className="w-full h-12" preserveAspectRatio="none" aria-hidden>
      <line x1="0" x2="120" y1={y(MAX_OK)} y2={y(MAX_OK)} className="cold-spark-limit" />
      <polyline points={points} fill="none" className="cold-spark-line" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// The phone: the same reading, wherever you are
function Phone({ cold }: { cold: Cold }) {
  const { temp, history, warm, leak } = cold;
  return (
    <div className="rfid-remote rfid-remote-phone rfid-remote-lg w-[210px]">
      <span aria-hidden className="rfid-remote-notch" />
      <div className="rfid-remote-body">
        <p className="font-mono text-[10px] text-slate-400">Cold room 1 · live</p>
        <p className={cn("mt-3 text-4xl font-semibold tabular-nums tracking-tight", warm ? "text-accent" : "text-foreground")}>{fmt(temp)}</p>
        <p className={cn("mt-1 flex items-center gap-1.5 font-mono text-[10px]", leak === "alarm" ? "text-[var(--rfid-bad)]" : warm ? "text-accent" : "text-[var(--rfid-ok)]")}>
          <span className={cn("inline-block w-1.5 h-1.5 rounded-full", leak === "alarm" ? "bg-[var(--rfid-bad)]" : warm ? "bg-accent" : "bg-[var(--rfid-ok)]")} />
          {leak === "alarm" ? "Leak detected" : warm ? "Above range" : "In range"}
        </p>
        <div className="mt-5 border-t border-rule pt-3">
          <p className="font-mono text-[9px] text-slate-500">Last {HISTORY} seconds</p>
          <Sparkline history={history} />
        </div>
        <p className="mt-3 mb-1 font-mono text-[9px] text-slate-500">Updated every second</p>
      </div>
    </div>
  );
}

function Log({ log, empty }: { log: Entry[]; empty: string }) {
  return (
    <div className="mt-6 border-t border-rule">
      <p className="pt-3 font-mono text-xs text-slate-400">Event log</p>
      {log.length === 0 ? (
        <p className="py-3 text-sm text-slate-500">{empty}</p>
      ) : (
        <ol className="mt-1">
          {log.map((entry) => (
            <li key={entry.id} className="rfid-log-row grid grid-cols-[auto_1fr] gap-3 py-2 border-b border-rule font-mono text-xs">
              <span className="text-slate-500">{entry.at}</span>
              <span className={cn("truncate", toneColor(entry.tone))}>{entry.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

const NOTE = "An illustration of how the system responds. The readings and range are simulated demo data.";

export default function ColdStorage({ kind = "both" }: { kind?: ColdFeatureKind }) {
  const cold = useColdRoom();
  const showMonitor = kind !== "leak";
  const showLeak = kind !== "monitor";

  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 md:gap-10 items-start">
      <Room cold={cold} />

      <div className="min-w-0">
        {showMonitor && (
          <>
            <p className="font-mono text-xs text-slate-400">Check it from your phone, wherever you are</p>
            <div className="mt-3 flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <Phone cold={cold} />
              <div className="min-w-0 text-center sm:text-left">
                <p className="text-sm text-slate-300 text-pretty">Leave the door open and watch the reading climb on the phone.</p>
                <button type="button" onClick={cold.toggleDoor} className={cn("rfid-remote-btn mt-3 max-w-[200px]", cold.doorOpen && "rfid-remote-btn-lock")}>
                  {cold.doorOpen ? "Close the door" : "Leave the door open"}
                </button>
              </div>
            </div>
          </>
        )}

        {showLeak && (
          <div className={cn(showMonitor && "mt-8")}>
            <p className="font-mono text-xs text-slate-400">Leak alarm</p>
            <div className="rfid-estop mt-3 flex items-center gap-4">
              <span aria-hidden className={cn("cold-siren", cold.leak === "alarm" && "cold-siren-on")}>
                <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 18v-6a5 5 0 0 1 10 0v6" />
                  <path d="M5 21h14M12 3v1.5M4.2 6.2l1 1M19.8 6.2l-1 1" />
                </svg>
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-foreground">
                  {cold.leak === "alarm" ? "Alarm sounding. A leak was detected." : cold.leak === "leaking" ? "Something is dripping…" : "No leak. The alarm is quiet."}
                </p>
                {cold.leak === "none" ? (
                  <button type="button" onClick={cold.startLeak} className="rfid-remote-btn cold-leak-btn mt-3 max-w-[200px]">
                    Cause a leak
                  </button>
                ) : (
                  <button type="button" onClick={cold.resetLeak} className="rfid-remote-btn rfid-remote-btn-lock mt-3 max-w-[200px]">
                    Fix it and reset
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <Log
          log={cold.log}
          empty={kind === "monitor" ? "Nothing yet. Try leaving the door open." : kind === "leak" ? "Nothing yet. Try causing a leak." : "Nothing yet. Open the door or cause a leak."}
        />
        <p className="mt-4 text-xs text-slate-500">{NOTE}</p>
      </div>
    </div>
  );
}
