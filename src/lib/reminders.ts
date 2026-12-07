export type ReminderState = "OVERDUE" | "SOON" | "OK";

export const SOON_DAYS = 15; // "próximo" = vence dentro de este margen
export const SOON_KM = 500;

type Due = { dueDate: Date | null; dueMileage: number | null };

export const REMINDER_LABEL: Record<ReminderState, string> = {
  OVERDUE: "Vencido",
  SOON: "Próximo",
  OK: "Al día",
};

export const REMINDER_STYLE: Record<ReminderState, string> = {
  OVERDUE: "bg-[#ff3b30]/12 text-danger",
  SOON: "bg-[#ff9f0a]/15 text-[#b25e00] dark:text-[#ff9f0a]",
  OK: "bg-black/5 text-muted dark:bg-white/10",
};

/** Kilometraje más reciente conocido del vehículo (el odómetro solo sube). */
export const currentKm = (orders: { mileage: number | null }[]): number | null => {
  const km = orders.map((o) => o.mileage).filter((m): m is number => m != null);
  return km.length ? Math.max(...km) : null;
};

const DAY = 86_400_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Días hasta el vencimiento por fecha (negativo = ya pasó). */
export const daysLeft = (dueDate: Date, now = new Date()) =>
  Math.round((startOfDay(dueDate).getTime() - startOfDay(now).getTime()) / DAY);

/** Vence con lo que ocurra primero: la fecha o el kilometraje. */
export function reminderState(r: Due, km: number | null, now = new Date()): ReminderState {
  let state: ReminderState = "OK";
  if (r.dueDate) {
    const d = daysLeft(r.dueDate, now);
    if (d <= 0) return "OVERDUE";
    if (d <= SOON_DAYS) state = "SOON";
  }
  if (r.dueMileage != null && km != null) {
    const left = r.dueMileage - km;
    if (left <= 0) return "OVERDUE";
    if (left <= SOON_KM) state = "SOON";
  }
  return state;
}

/** Texto corto: "vence el 5/3/2027 o a los 85 000 km". */
export function dueText(r: Due, km: number | null, now = new Date()): string {
  const parts: string[] = [];
  if (r.dueDate) {
    const d = daysLeft(r.dueDate, now);
    const when = r.dueDate.toLocaleDateString("es-CR");
    parts.push(d < 0 ? `venció el ${when}` : d === 0 ? "vence hoy" : `${when} (en ${d} día${d === 1 ? "" : "s"})`);
  }
  if (r.dueMileage != null) {
    const abs = `${r.dueMileage.toLocaleString("es-CR")} km`;
    if (km == null) parts.push(abs);
    else {
      const left = r.dueMileage - km;
      parts.push(left <= 0 ? `${abs} (pasado por ${(-left).toLocaleString("es-CR")} km)` : `${abs} (faltan ${left.toLocaleString("es-CR")} km)`);
    }
  }
  return parts.join(" o ");
}

export const addMonths = (from: Date, months: number) => {
  const d = startOfDay(from);
  d.setMonth(d.getMonth() + months);
  return d;
};
