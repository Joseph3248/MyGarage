import { DATE_RE, addDaysStr, parseSlot, todayCR } from "./agenda";

// Rangos de fechas para Caja y Reportes, siempre en hora de Costa Rica.
export type RangeKey = "today" | "week" | "month" | "lastmonth" | "quarter" | "year" | "custom";

export type Range = {
  key: RangeKey;
  /** Primer y último día, incluidos (YYYY-MM-DD). */
  fromStr: string;
  toStr: string;
  /** Instantes reales: [from, to) */
  from: Date;
  to: Date;
  days: number;
};

const monthStart = (d: string) => `${d.slice(0, 7)}-01`;
const shiftMonth = (d: string, n: number) => {
  const y = Number(d.slice(0, 4)), m = Number(d.slice(5, 7)) - 1 + n;
  const yy = y + Math.floor(m / 12), mm = ((m % 12) + 12) % 12;
  return `${yy}-${String(mm + 1).padStart(2, "0")}-01`;
};

export const daysBetween = (a: string, b: string) =>
  Math.round((parseSlot(b, "12:00").getTime() - parseSlot(a, "12:00").getTime()) / 86_400_000);

export function resolveRange(allowed: readonly RangeKey[], fallback: RangeKey, sp: { range?: string; from?: string; to?: string }): Range {
  const key = (allowed as readonly string[]).includes(sp.range ?? "") ? (sp.range as RangeKey) : fallback;
  const today = todayCR();
  let fromStr = today, toStr = today;
  if (key === "week") fromStr = addDaysStr(today, -6);
  if (key === "month") fromStr = monthStart(today);
  if (key === "lastmonth") { fromStr = shiftMonth(today, -1); toStr = addDaysStr(monthStart(today), -1); }
  if (key === "quarter") fromStr = shiftMonth(today, -2); // este mes y los 2 anteriores
  if (key === "year") fromStr = `${today.slice(0, 4)}-01-01`;
  if (key === "custom") {
    const f = DATE_RE.test(sp.from ?? "") ? sp.from! : today;
    const t = DATE_RE.test(sp.to ?? "") ? sp.to! : f;
    fromStr = f <= t ? f : t;
    toStr = f <= t ? t : f;
  }
  return {
    key, fromStr, toStr,
    from: parseSlot(fromStr, "00:00"),
    to: parseSlot(addDaysStr(toStr, 1), "00:00"),
    days: daysBetween(fromStr, toStr) + 1,
  };
}

export const fmtDay = (d: string, style: "long" | "medium" = "medium") =>
  new Intl.DateTimeFormat("es-CR", { timeZone: "America/Costa_Rica", dateStyle: style }).format(parseSlot(d, "12:00"));

export const rangeLabel = (r: Range) =>
  r.fromStr === r.toStr ? fmtDay(r.fromStr, "long") : `${fmtDay(r.fromStr)} – ${fmtDay(r.toStr)}`;
