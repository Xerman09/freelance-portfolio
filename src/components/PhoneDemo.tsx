"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// A working phone for the sample mobile project. Everything happens in this component's state: nothing is saved or sent.
const TABS = [
  { id: "home", label: "Home", icon: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" },
  { id: "history", label: "History", icon: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" },
  { id: "profile", label: "Profile", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20a7 7 0 0 1 14 0" },
];

const SAMPLE_WEEK = [
  { day: "Mon", hours: 8.0 },
  { day: "Tue", hours: 7.5 },
  { day: "Wed", hours: 8.5 },
  { day: "Thu", hours: 6.5 },
  { day: "Fri", hours: 7.0 },
];
const MOST_HOURS = Math.max(...SAMPLE_WEEK.map((d) => d.hours));

type Entry = { label: string; at: string };

const clockOf = (date: Date) => date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

function elapsedMs(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const part = (n: number) => String(n).padStart(2, "0");
  return `${part(Math.floor(seconds / 3600))}:${part(Math.floor(seconds / 60) % 60)}:${part(seconds % 60)}`;
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onChange} className="app-row">
      {label}
      <span className={cn("app-switch", on && "is-on")}><span /></span>
    </button>
  );
}

export default function PhoneDemo() {
  const [tab, setTab] = useState(0);
  const [now, setNow] = useState<Date | null>(null);
  const [since, setSince] = useState<number | null>(null);
  const [breakStart, setBreakStart] = useState<number | null>(null);
  const [breakTotalMs, setBreakTotalMs] = useState(0);
  const [log, setLog] = useState<Entry[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [reminders, setReminders] = useState(true);
  const [lightScreen, setLightScreen] = useState(false);

  // The real time starts after hydration, so the server and browser first render the same thing
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = requestAnimationFrame(tick);
    const timer = setInterval(tick, 1000);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(timer);
  }, [toast]);

  const punch = () => {
    const at = new Date();
    if (since === null) {
      setSince(at.getTime());
      setBreakStart(null);
      setBreakTotalMs(0);
      setLog((entries) => [{ label: "Timed in", at: clockOf(at) }, ...entries]);
      setToast(`Timed in at ${clockOf(at)}`);
    } else {
      setSince(null);
      setBreakStart(null);
      setBreakTotalMs(0);
      setLog((entries) => [{ label: "Timed out", at: clockOf(at) }, ...entries]);
      setToast(`Timed out at ${clockOf(at)}`);
    }
  };

  const toggleBreak = () => {
    if (since === null) return;
    const at = new Date();
    if (breakStart === null) {
      setBreakStart(at.getTime());
      setLog((entries) => [{ label: "Break in", at: clockOf(at) }, ...entries]);
      setToast(`Break started at ${clockOf(at)}`);
    } else {
      setBreakTotalMs((prev) => prev + (at.getTime() - breakStart));
      setBreakStart(null);
      setLog((entries) => [{ label: "Break out", at: clockOf(at) }, ...entries]);
      setToast(`Break ended at ${clockOf(at)}`);
    }
  };

  const reset = () => {
    setSince(null);
    setBreakStart(null);
    setBreakTotalMs(0);
    setLog([]);
    setToast("Demo reset");
  };

  const clockedIn = since !== null;
  const onBreak = breakStart !== null;
  const workedMs =
    since !== null && now
      ? (onBreak ? breakStart : now.getTime()) - since - breakTotalMs
      : 0;

  return (
    <div className="phone" role="group" aria-label="Working demo of the sample mobile app">
      <span aria-hidden className="phone-button phone-button-power" />
      <span aria-hidden className="phone-button phone-button-volume" />

      <div className={cn("phone-screen", lightScreen && "is-light")}>
        <div className="phone-status">
          <span>{now ? clockOf(now) : ""}</span>
          <span aria-hidden className="phone-island" />
          <svg aria-hidden viewBox="0 0 28 12" className="phone-signal">
            <path d="M1 11V8M5 11V6M9 11V4M13 11V1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <rect x="17.5" y="2.5" width="10" height="7" rx="1.5" fill="currentColor" />
          </svg>
        </div>

        <div role="status" className={cn("app-toast", toast && "is-shown")}>{toast}</div>

        <div className="app-view">
          <div className="app-track" style={{ "--tab": tab } as React.CSSProperties}>
            <section inert={tab !== 0} className={cn("app-pane", tab === 0 && "is-active")}>
              <p className="app-kicker">{now ? now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }) : "Today"}</p>
              <h3 className="app-title">Today</h3>

              <div className="app-card app-status">
                <span className={cn("app-dot", clockedIn && "is-on")} />
                {onBreak ? "On break" : clockedIn ? "On the clock" : "Not timed in"}
                <span className="app-elapsed">{clockedIn ? elapsedMs(workedMs) : "00:00:00"}</span>
              </div>

              <div className="flex flex-col gap-2">
                <button type="button" onClick={punch} className={cn("app-punch", clockedIn && "is-on")}>
                  {clockedIn ? "Time out" : "Time in"}
                </button>
                {clockedIn && (
                  <button type="button" onClick={toggleBreak} className="app-row justify-center font-medium">
                    {onBreak ? "Break out" : "Break in"}
                  </button>
                )}
              </div>

              <p className="app-label">Latest</p>
              <div className="app-card app-latest">
                {log[0] ? (
                  <>
                    {log[0].label}
                    <span>{log[0].at}</span>
                  </>
                ) : (
                  "No activity yet today"
                )}
              </div>
            </section>

            <section inert={tab !== 1} className={cn("app-pane", tab === 1 && "is-active")}>
              <p className="app-kicker">Sample data</p>
              <h3 className="app-title">History</h3>

              <div className="app-card app-chart">
                {SAMPLE_WEEK.map((d, i) => (
                  <div key={d.day}>
                    <span className="app-bar" style={{ "--h": d.hours / MOST_HOURS, "--i": i } as React.CSSProperties} />
                    <span>{d.day}</span>
                  </div>
                ))}
              </div>

              <p className="app-label">Today</p>
              <ul className="app-card app-list">
                {log.length === 0 && <li>Nothing yet. Tap Time in on Home.</li>}
                {log.slice(0, 3).map((entry, i) => (
                  <li key={log.length - i}>{entry.label}<span>{entry.at}</span></li>
                ))}
              </ul>
            </section>

            <section inert={tab !== 2} className={cn("app-pane", tab === 2 && "is-active")}>
              <p className="app-kicker">Account</p>
              <h3 className="app-title">Profile</h3>

              <div className="app-card app-person">
                <span aria-hidden className="app-avatar">SU</span>
                <div>
                  <p>Sample User</p>
                  <span>Demo account</span>
                </div>
              </div>

              <div className="app-card app-settings">
                <Toggle label="Reminders" on={reminders} onChange={() => setReminders(!reminders)} />
                <Toggle label="Light screen" on={lightScreen} onChange={() => setLightScreen(!lightScreen)} />
                <button type="button" onClick={reset} className="app-row">Reset demo</button>
              </div>
            </section>
          </div>
        </div>

        <nav aria-label="App" className="app-tabs">
          {TABS.map((item, i) => (
            <button key={item.id} type="button" aria-current={tab === i ? "page" : undefined} onClick={() => setTab(i)}>
              <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={item.icon} />
              </svg>
              {item.label}
            </button>
          ))}
        </nav>
        <span aria-hidden className="phone-home" />
      </div>
    </div>
  );
}
