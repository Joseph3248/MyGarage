import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { AppointmentActions } from "@/components/AppointmentActions";
import {
  APPT_LABEL, APPT_STYLE, DATE_RE, addDaysStr, dayNum, dayRange, endTime, fmtDow, fmtLongDay, fmtTime,
  isApptStatus, todayCR, weekStart, ymd,
} from "@/lib/agenda";

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  await requireUser();
  const { date } = await searchParams;
  const today = todayCR();
  const day = date && DATE_RE.test(date) ? date : today;

  const monday = weekStart(day);
  const week = Array.from({ length: 7 }, (_, i) => addDaysStr(monday, i));
  const weekRows = await db.appointment.findMany({
    where: { startsAt: { gte: dayRange(week[0]).gte, lt: dayRange(week[6]).lt }, status: { not: "CANCELLED" } },
    select: { startsAt: true },
  });
  const counts = new Map<string, number>();
  for (const r of weekRows) counts.set(ymd(r.startsAt), (counts.get(ymd(r.startsAt)) ?? 0) + 1);

  const list = await db.appointment.findMany({
    where: { startsAt: dayRange(day) },
    include: { vehicle: { include: { customer: true } } },
    orderBy: { startsAt: "asc" },
  });
  const active = list.filter((a) => a.status !== "CANCELLED");
  const overlaps = new Set(
    active.filter((a, i) => active.some((b, j) => i !== j && a.startsAt < endTime(b.startsAt, b.durationMin) && b.startsAt < endTime(a.startsAt, a.durationMin)))
      .map((a) => a.id),
  );

  const to = (d: string) => `/appointments?date=${d}`;
  const nav = "btn btn-ghost !px-4 !py-1.5 !text-sm";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-semibold">Agenda</h1>
        <Link href={`/appointments/new?date=${day}`} className="btn">Nueva cita</Link>
      </div>

      <div className="card p-3 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Link href={to(addDaysStr(day, -7))} className={nav} aria-label="Semana anterior">‹ Semana</Link>
          <Link href={to(today)} className={nav}>Hoy</Link>
          <Link href={to(addDaysStr(day, 7))} className={nav} aria-label="Semana siguiente">Semana ›</Link>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {week.map((d) => {
            const n = counts.get(d) ?? 0;
            const sel = d === day;
            return (
              <Link key={d} href={to(d)} aria-current={sel ? "date" : undefined}
                className={`rounded-2xl py-2 text-center transition-colors ${sel ? "bg-accent text-white" : "hover:bg-bg"} ${d === today && !sel ? "ring-1 ring-accent" : ""}`}>
                <span className={`block text-[11px] uppercase ${sel ? "text-white/80" : "text-muted"}`}>{fmtDow(d)}</span>
                <span className="block text-lg font-semibold leading-tight">{dayNum(d)}</span>
                <span className={`block text-[11px] h-4 ${sel ? "text-white/90" : "text-accent"}`}>{n > 0 ? `${n} cita${n === 1 ? "" : "s"}` : ""}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold first-letter:uppercase">
          {fmtLongDay(day)}{day === today && <span className="ml-2 align-middle text-xs font-medium rounded-full px-2.5 py-1 bg-accent/12 text-accent normal-case">Hoy</span>}
        </h2>
        <div className="flex gap-2">
          <Link href={to(addDaysStr(day, -1))} className={nav}>‹ Día</Link>
          <Link href={to(addDaysStr(day, 1))} className={nav}>Día ›</Link>
        </div>
      </div>

      <div className="space-y-3">
        {list.length === 0 && (
          <div className="card p-6 text-center space-y-3">
            <p className="text-muted">No hay citas este día.</p>
            <Link href={`/appointments/new?date=${day}`} className="btn btn-ghost">Agendar una cita</Link>
          </div>
        )}
        {list.map((a) => {
          const st = isApptStatus(a.status) ? a.status : "SCHEDULED";
          const v = a.vehicle;
          return (
            <div key={a.id} className={`card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${st === "CANCELLED" ? "opacity-60" : ""}`}>
              <div className="flex gap-4 min-w-0">
                <div className="shrink-0 w-20 text-sm">
                  <p className="font-semibold text-base">{fmtTime(a.startsAt)}</p>
                  <p className="text-muted">{fmtTime(endTime(a.startsAt, a.durationMin))}</p>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium">{a.reason}</p>
                    <span className={`text-xs font-medium rounded-full px-2.5 py-1 ${APPT_STYLE[st]}`}>{APPT_LABEL[st]}</span>
                  </div>
                  <p className="text-sm text-muted">
                    <Link href={`/vehicles/${v.id}`} className="text-accent">{v.brand} {v.model}</Link>
                    {" · "}<span className="font-mono">{v.plate}</span> · {v.customer.name}
                  </p>
                  {a.notes && <p className="text-sm mt-1 break-words">{a.notes}</p>}
                  {overlaps.has(a.id) && <p className="text-xs mt-1 text-[#b25e00] dark:text-[#ff9f0a]">Coincide con otra cita a esa hora</p>}
                </div>
              </div>
              <AppointmentActions id={a.id} status={st} orderId={a.orderId} what={`la cita de ${v.plate}`} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
