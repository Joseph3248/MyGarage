import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ReminderActions } from "@/components/ReminderActions";
import { REMINDER_LABEL, REMINDER_STYLE, currentKm, dueText, reminderState, type ReminderState } from "@/lib/reminders";

const ORDER: Record<ReminderState, number> = { OVERDUE: 0, SOON: 1, OK: 2 };

export default async function RemindersPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  await requireUser();
  const { f = "" } = await searchParams;
  const rows = await db.reminder.findMany({
    where: { doneAt: null },
    include: { vehicle: { include: { customer: true, orders: { select: { mileage: true } } } } },
  });
  const now = new Date();
  const all = rows
    .map((r) => {
      const km = currentKm(r.vehicle.orders);
      return { r, km, state: reminderState(r, km, now) };
    })
    .sort((a, b) =>
      ORDER[a.state] - ORDER[b.state] ||
      (a.r.dueDate?.getTime() ?? Infinity) - (b.r.dueDate?.getTime() ?? Infinity));
  const count = (s: ReminderState) => all.filter((x) => x.state === s).length;
  const shown = f === "overdue" ? all.filter((x) => x.state === "OVERDUE")
    : f === "soon" ? all.filter((x) => x.state === "SOON")
    : all;

  const chip = (href: string, label: string, active: boolean) => (
    <Link href={href} className={`rounded-full px-3.5 sm:px-4 py-2 sm:py-1.5 text-sm whitespace-nowrap ${active ? "bg-accent text-white" : "bg-surface text-muted"}`}>{label}</Link>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold">Recordatorios</h1>
        <p className="text-muted mt-1">Servicios que les toca a tus clientes. Avísales por WhatsApp.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {chip("/reminders", `Todos (${all.length})`, !f)}
        {chip("/reminders?f=overdue", `Vencidos (${count("OVERDUE")})`, f === "overdue")}
        {chip("/reminders?f=soon", `Próximos (${count("SOON")})`, f === "soon")}
      </div>
      <div className="card overflow-hidden">
        {shown.length === 0 && (
          <p className="p-6 text-muted">
            {all.length === 0 ? "No hay recordatorios. Se programan desde la orden de trabajo, en “Próximo servicio”." : "Nada en esta categoría."}
          </p>
        )}
        {shown.map(({ r, km, state }) => (
          <div key={r.id} className="row flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-medium">{r.title}</p>
                <span className={`text-xs font-medium rounded-full px-2.5 py-1 ${REMINDER_STYLE[state]}`}>{REMINDER_LABEL[state]}</span>
              </div>
              <p className="text-sm text-muted">
                <Link href={`/vehicles/${r.vehicleId}`} className="text-accent">{r.vehicle.brand} {r.vehicle.model}</Link>
                {" · "}<span className="font-mono">{r.vehicle.plate}</span> · {r.vehicle.customer.name}
              </p>
              <p className="text-sm text-muted">{dueText(r, km, now)}</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Link href={`/appointments/new?vehicleId=${r.vehicleId}&reason=${encodeURIComponent(r.title)}`} className="btn btn-ghost !px-3 !py-1.5 !text-sm">Agendar cita</Link>
              <ReminderActions id={r.id} what={`el recordatorio ${r.title}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
