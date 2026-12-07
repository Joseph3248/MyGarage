import Link from "next/link";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { STATUSES, STATUS_LABEL, money, orderTotal } from "@/lib/orders";
import { StatusBadge } from "@/components/StatusBadge";
import { PdfButtons } from "@/components/PdfButtons";
import { PhotoGallery } from "@/components/PhotoGallery";
import { ItemForm, MetaForm } from "@/components/OrderForms";
import { PaymentForm } from "@/components/PaymentForm";
import { PayBadge } from "@/components/PayBadge";
import { METHOD_LABEL, balanceOf, isMethod, paidTotal, payState } from "@/lib/payments";
import { ReminderForm } from "@/components/ReminderForm";
import { ReminderActions } from "@/components/ReminderActions";
import { currentKm, dueText } from "@/lib/reminders";
import { addReminder } from "../../reminders/actions";
import { addItem, addPayment, deleteOrder, deletePayment, removeItem, saveOrderMeta, setStatus } from "../actions";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const o = await db.workOrder.findUnique({
    where: { id },
    include: {
      vehicle: { include: { customer: true, orders: { select: { mileage: true } } } }, mechanic: true,
      reminders: { orderBy: { createdAt: "asc" } }, items: { orderBy: { id: "asc" } },
      photos: { select: { id: true, createdAt: true }, orderBy: { createdAt: "asc" } },
      payments: { include: { createdBy: { select: { name: true } } }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!o) notFound();
  const total = orderTotal(o.items);
  const paid = paidTotal(o.payments);
  const balance = balanceOf(total, o.payments);
  const pay = payState(total, o.payments);
  const [mechanics, parts, services] = await Promise.all([
    db.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.part.findMany({ select: { id: true, code: true, name: true, price: true, stock: true }, orderBy: { name: "asc" } }),
    db.service.findMany({ where: { active: true }, select: { id: true, name: true, price: true }, orderBy: { name: "asc" } }),
  ]);
  const isAdmin = user.role === "ADMIN";
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href="/orders" className="text-accent text-sm inline-block py-2 pr-4 -my-1">‹ Órdenes</Link>
          <h1 className="text-2xl sm:text-3xl font-semibold mt-1">Orden #{o.number}</h1>
          <p className="text-muted">
            <Link href={`/customers/${o.vehicle.customerId}`} className="text-accent inline-block py-1.5 -my-1.5">{o.vehicle.customer.name}</Link>
            {" · "}{o.vehicle.brand} {o.vehicle.model} {o.vehicle.year} · <span className="font-mono">{o.vehicle.plate}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PayBadge state={pay} />
          <StatusBadge status={o.status} />
        </div>
      </div>

      <section className="card p-5 space-y-3">
        <p className="label !m-0">Problema reportado</p>
        <p>{o.complaint}</p>
        <p className="text-sm text-muted">
          {o.mileage != null && <>{o.mileage.toLocaleString("es-CR")} km · </>}
          Ingreso {o.createdAt.toLocaleDateString("es-CR")}
          {o.mechanic && <> · Mecánico: {o.mechanic.name}</>}
        </p>
      </section>

      <section className="card p-5 space-y-3">
        <h2 className="text-lg font-semibold">Fotos del vehículo</h2>
        <PhotoGallery orderId={o.id} photos={o.photos.map((p) => ({ id: p.id, createdAt: p.createdAt.toISOString() }))} />
      </section>

      <section className="space-y-2">
        <p className="label">Estado</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STATUSES.map((s) => (
            <form key={s} action={setStatus.bind(null, o.id, s)}>
              <button className={`btn w-full ${o.status === s ? "" : "btn-ghost"}`}>{STATUS_LABEL[s]}</button>
            </form>
          ))}
        </div>
      </section>

      <section className="card overflow-hidden">
        <h2 className="px-5 pt-5 pb-2 text-lg font-semibold">Servicios y piezas</h2>
        {o.items.length === 0 && <p className="px-5 pb-4 text-muted text-sm">Aún no hay conceptos.</p>}
        {o.items.map((i) => (
          <div key={i.id} className="row flex items-center justify-between gap-3 px-5 py-3">
            <div className="min-w-0">
              <p className="truncate">{i.description}</p>
              <p className="text-sm text-muted">{i.quantity} × {money(i.unitPrice)}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-medium">{money(i.quantity * i.unitPrice)}</span>
              <ConfirmDelete compact action={removeItem.bind(null, o.id, i.id)} what={i.description} />
            </div>
          </div>
        ))}
        <div className="row flex items-center justify-between px-5 py-4 bg-bg/50">
          <span className="font-semibold">Total</span>
          <span className="text-xl font-semibold">{money(orderTotal(o.items))}</span>
        </div>
        <ItemForm action={addItem.bind(null, o.id)} parts={parts} services={services} />
      </section>

      <section className="card overflow-hidden">
        <h2 className="px-5 pt-5 pb-3 text-lg font-semibold">Pagos</h2>
        <div className="grid grid-cols-3 gap-2 px-5 pb-4 text-center">
          <div><p className="text-xs text-muted">Total</p><p className="font-semibold">{money(total)}</p></div>
          <div><p className="text-xs text-muted">Pagado</p><p className="font-semibold text-[#248a3d]">{money(paid)}</p></div>
          <div>
            <p className="text-xs text-muted">{balance < -0.004 ? "A favor" : "Saldo"}</p>
            <p className={`font-semibold ${balance > 0.004 ? "text-danger" : ""}`}>{money(Math.abs(balance))}</p>
          </div>
        </div>
        {o.payments.length === 0 && <p className="px-5 pb-4 text-sm text-muted">Aún no hay pagos registrados.</p>}
        {o.payments.map((p) => (
          <div key={p.id} className="row flex items-center justify-between gap-3 px-5 py-3">
            <div className="min-w-0">
              <p className="font-medium">{isMethod(p.method) ? METHOD_LABEL[p.method] : p.method}{p.note ? <span className="text-muted font-normal"> · {p.note}</span> : null}</p>
              <p className="text-sm text-muted" suppressHydrationWarning>
                {p.createdAt.toLocaleString("es-CR", { dateStyle: "medium", timeStyle: "short" })}{p.createdBy ? ` · ${p.createdBy.name}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-semibold">{money(p.amount)}</span>
              {isAdmin && <ConfirmDelete compact action={deletePayment.bind(null, o.id, p.id)} what={`el pago de ${money(p.amount)}`} />}
            </div>
          </div>
        ))}
        {balance > 0.004 && total > 0 ? (
          <PaymentForm key={`${o.payments.length}-${balance}`} action={addPayment.bind(null, o.id)} balance={balance} />
        ) : total <= 0 ? (
          <p className="px-5 py-4 border-t border-line text-sm text-muted">Agrega servicios o piezas para poder cobrar.</p>
        ) : (
          <p className="px-5 py-4 border-t border-line text-sm text-[#248a3d] font-medium">✓ Orden pagada por completo</p>
        )}
      </section>

      <section className="card overflow-hidden">
        <h2 className="px-5 pt-5 pb-3 text-lg font-semibold">Próximo servicio</h2>
        {o.reminders.length === 0 && <p className="px-5 pb-4 text-sm text-muted">Programa un aviso para que el cliente vuelva (ej. cambio de aceite en 6 meses).</p>}
        {o.reminders.map((r) => (
          <div key={r.id} className="row flex flex-wrap items-center justify-between gap-3 px-5 py-3">
            <div className="min-w-0">
              <p className={`font-medium ${r.doneAt ? "text-muted line-through" : ""}`}>{r.title}</p>
              <p className="text-sm text-muted">{r.doneAt ? "Hecho" : dueText(r, currentKm(o.vehicle.orders), new Date())}</p>
            </div>
            <ReminderActions id={r.id} what={`el recordatorio ${r.title}`} pending={!r.doneAt} />
          </div>
        ))}
        <ReminderForm action={addReminder.bind(null, o.id)} suggestions={services.map((s) => s.name)} />
        <p className="px-5 pb-2 text-sm"><Link href={`/vehicles/${o.vehicleId}`} className="text-accent inline-block py-2">Ver historial del vehículo ›</Link></p>
      </section>

      <section className="space-y-2">
        <p className="label">Documentos para el cliente</p>
        <PdfButtons orderId={o.id} number={o.number} />
      </section>

      <section className="card p-5">
        <MetaForm action={saveOrderMeta.bind(null, o.id)} notes={o.notes} mechanicId={o.mechanicId} mechanics={mechanics} isAdmin={isAdmin} />
      </section>

      {isAdmin && (
        o.payments.length > 0 ? (
          <p className="text-sm text-muted">Esta orden tiene pagos registrados, por eso no se puede eliminar. Para eliminarla, quita primero sus pagos.</p>
        ) : (
          <ConfirmDelete action={deleteOrder.bind(null, o.id)} label="Eliminar orden" what={`la orden #${o.number}`} />
        )
      )}
    </div>
  );
}
