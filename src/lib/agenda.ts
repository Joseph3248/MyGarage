// La agenda siempre se calcula en hora de Costa Rica (UTC-6, sin horario de verano),
// sin importar en qué zona horaria corra el servidor.
export const TZ = "America/Costa_Rica";
const OFFSET = "-06:00";

export const APPT_STATUSES = ["SCHEDULED", "ARRIVED", "CANCELLED", "NO_SHOW"] as const;
export type ApptStatus = (typeof APPT_STATUSES)[number];

export const APPT_LABEL: Record<ApptStatus, string> = {
  SCHEDULED: "Programada",
  ARRIVED: "Con orden",
  CANCELLED: "Cancelada",
  NO_SHOW: "No llegó",
};

export const APPT_STYLE: Record<ApptStatus, string> = {
  SCHEDULED: "bg-accent/12 text-accent",
  ARRIVED: "bg-[#34c759]/15 text-[#248a3d] dark:text-[#30d158]",
  CANCELLED: "bg-black/5 text-muted dark:bg-white/10",
  NO_SHOW: "bg-[#ff3b30]/12 text-danger",
};

export const isApptStatus = (s: string): s is ApptStatus => (APPT_STATUSES as readonly string[]).includes(s);

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** "2026-12-08" + "09:30" → instante real (hora de Costa Rica). */
export const parseSlot = (date: string, time: string) => new Date(`${date}T${time}:00${OFFSET}`);

/** Fecha (YYYY-MM-DD) de un instante, vista en Costa Rica. */
export const ymd = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

export const hhmm = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);

export const todayCR = () => ymd(new Date());

/** Suma días a una fecha YYYY-MM-DD. */
export const addDaysStr = (date: string, n: number) => {
  const d = new Date(`${date}T12:00:00${OFFSET}`);
  d.setUTCDate(d.getUTCDate() + n);
  return ymd(d);
};

/** Lunes de la semana de esa fecha. */
export const weekStart = (date: string) => {
  const dow = new Date(`${date}T12:00:00${OFFSET}`).getUTCDay(); // 0 = domingo
  return addDaysStr(date, -((dow + 6) % 7));
};

/** [inicio, fin) del día en hora de Costa Rica. */
export const dayRange = (date: string) => ({ gte: parseSlot(date, "00:00"), lt: parseSlot(addDaysStr(date, 1), "00:00") });

export const fmtTime = (d: Date) =>
  new Intl.DateTimeFormat("es-CR", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(d);

export const fmtLongDay = (date: string) =>
  new Intl.DateTimeFormat("es-CR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(new Date(`${date}T12:00:00${OFFSET}`));

export const fmtDow = (date: string) =>
  new Intl.DateTimeFormat("es-CR", { timeZone: TZ, weekday: "short" }).format(new Date(`${date}T12:00:00${OFFSET}`)).replace(".", "");

export const dayNum = (date: string) => Number(date.slice(8, 10));

export const endTime = (start: Date, mins: number) => new Date(start.getTime() + mins * 60_000);
