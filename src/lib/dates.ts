// Helpers for the free-text dates in data.json ("July 27, 2026 - Present", "2023-10-15", ...)

export type Period = { start: Date | null; end: Date | null; isPresent: boolean };

const parse = (s: string): Date | null => {
  // Bare ISO dates parse as UTC midnight, which shifts a day in some timezones; read them as local
  const t = s.trim();
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(t) ? `${t}T00:00` : t);
  return isNaN(d.getTime()) ? null : d;
};

// Split "Start – End" on a spaced hyphen or en dash
export function parsePeriod(period: string): Period {
  const [startStr, endStr = ""] = period.split(/\s[-–]\s/);
  const isPresent = /present/i.test(endStr);
  return { start: parse(startStr), end: isPresent ? null : parse(endStr), isPresent };
}

export function formatMonth(d: Date | null): string {
  return d ? d.toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "";
}

export function formatPeriod(p: Period): string {
  return `${formatMonth(p.start)} – ${p.isPresent ? "present" : formatMonth(p.end)}`;
}

// "1 yr 3 mo", "4 mo", "< 1 mo"
export function formatDuration(start: Date | null, end: Date | null): string {
  if (!start) return "";
  const to = end ?? new Date();
  const months = (to.getFullYear() - start.getFullYear()) * 12 + (to.getMonth() - start.getMonth()) + (to.getDate() >= start.getDate() ? 0 : -1);
  if (months < 1) return "< 1 mo";
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y && `${y} yr`, m && `${m} mo`].filter(Boolean).join(" ");
}

// Normalise single dates to "Oct 15, 2023"; leave anything unparseable untouched
export function formatDay(s?: string | null): string {
  if (!s) return "";
  const d = parse(s);
  return d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : s;
}
