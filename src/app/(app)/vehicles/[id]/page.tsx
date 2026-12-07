import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { money, orderTotal } from "@/lib/orders";
import { StatusBadge } from "@/components/StatusBadge";
import { ReminderActions } from "@/components/ReminderActions";
import { REMINDER_LABEL, REMINDER_STYLE, currentKm, dueText, reminderState } from "@/lib/reminders";

export default async function VehiclePage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const v = await db.vehicle.findUnique({
    where: { id },
    include: {
      customer: true,
      orders: { orderBy: { createdAt: "desc" }, include: { items: true } },
      reminders: { orderBy: [{ doneAt: "asc" }, { dueDate: "asc" }] },
    },
  });
  if (!v) notFound();
  const km = currentKm(v.orders);
  const now = new Date();
  const pending = v.reminders.filter((r) => !r.doneAt);
  const spent = v.orders.reduce((t, o) => t + orderTotal(o.items), 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link href={`/customers/${v.customerId}`} className="text-accent text-sm inline-block py-2 pr-4 -my-1">‹ {v.customer.name}</Link>
          <h1 className="text-2xl sm:text-3xl font-semibold mt-1">
            {v.brand} {v.model} <span className="text-muted font-normal">{v.year}</span>
          </h1>
          <p className="text-muted">
            <span className="font-mono">{v.plate}</span>{v.color ? ` · ${v.color}` : ""} · {v.customer.phone}
          </p>
          {v.notes && <p className="mt-2 text-sm">{v.notes}</p>}
        </div>
        <div className="flex gap-2">
          <Link href={`/orders/new?vehicleId=${v.id}`} className="btn">Nueva orden</Link>
          <Link href={`/appointments/new?vehicleId=${v.id}`} className="btn btn-ghost">Agendar cita</Link>
          <Link href={`/vehicles/${v.id}/edit`} className="btn btn-ghost">Editar</Link>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="card p-4"><p className="text-xs text-muted">Servicios</p><p className="text-2xl font-semibold mt-1">{v.orders.length}</p></div>
        <div className="card p-4"><p className="text-xs text-muted">Último km</p><p className="text-2xl font-semibold mt-1">{km != null ? km.toLocaleString("es-CR") : "—"}</p></div>
        <div className="card p-4"><p className="text-xs text-muted">Total facturado</p><p className="text-2xl font-semibold mt-1 truncate">{money(spent)}</p></div>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Próximos servicios</h2>
        <div className="card overflow-hidden">
          {pending.length === 0 && (
            <p className="p-5 text-muted text-sm">Sin recordatorios. Prográmalos desde una orden, en “Próximo servicio”.</p>
          )}
          {pending.map((r) => {
            const state = reminderState(r, km, now);
            return (
              <div key={r.id} className="row flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium">{r.title}</p>
                    <span className={`text-xs font-medium rounded-full px-2.5 py-1 ${REMINDER_STYLE[state]}`}>{REMINDER_LABEL[state]}</span>
                  </div>
                  <p className="text-sm text-muted">{dueText(r, km, now)}</p>
                </div>
                <ReminderActions id={r.id} what={`el recordatorio ${r.title}`} />
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Historial de servicios</h2>
        <div className="card overflow-hidden">
          {v.orders.length === 0 && <p className="p-5 text-muted text-sm">Este vehículo aún no tiene órdenes.</p>}
          {v.orders.map((o) => (
            <Link key={o.id} href={`/orders/${o.id}`} className="row block px-4 sm:px-5 py-4 hover:bg-bg transition-colors">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3">
                <p className="font-medium">
                  #{o.number} · {o.createdAt.toLocaleDateString("es-CR", { dateStyle: "medium" })}
                  {o.mileage != null && <span className="text-muted font-normal"> · {o.mileage.toLocaleString("es-CR")} km</span>}
                </p>
                <div className="flex items-center gap-3 shrink-0">
                  <StatusBadge status={o.status} />
                  <span className="font-medium">{money(orderTotal(o.items))}</span>
                </div>
              </div>
              <p className="text-sm text-muted mt-1">{o.complaint}</p>
              {o.items.length > 0 && (
                <p className="text-sm mt-1 line-clamp-2">{o.items.map((i) => i.description).join(" · ")}</p>
              )}
            </Link>
          ))}
        </div>
      </section>

      {v.reminders.some((r) => r.doneAt) && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Recordatorios cumplidos</h2>
          <div className="card overflow-hidden">
            {v.reminders.filter((r) => r.doneAt).map((r) => (
              <div key={r.id} className="row flex items-center justify-between gap-3 px-4 sm:px-5 py-3">
                <div className="min-w-0">
                  <p className="font-medium text-muted">{r.title}</p>
                  <p className="text-sm text-muted">Hecho el {r.doneAt!.toLocaleDateString("es-CR")}</p>
                </div>
                <ReminderActions id={r.id} what={`el recordatorio ${r.title}`} pending={false} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
