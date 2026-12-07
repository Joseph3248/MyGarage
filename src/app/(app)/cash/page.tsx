import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { money, orderTotal } from "@/lib/orders";
import { rangeLabel, resolveRange } from "@/lib/range";
import { METHODS, METHOD_LABEL, balanceOf, isMethod, round2 } from "@/lib/payments";

type SP = { range?: string; from?: string; to?: string };

const KEYS = ["today", "week", "month", "custom"] as const;
const PRESETS = [
  { key: "today", label: "Hoy" },
  { key: "week", label: "7 días" },
  { key: "month", label: "Este mes" },
  { key: "custom", label: "Personalizado" },
] as const;

export default async function CashPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sp = await searchParams;
  const r = resolveRange(KEYS, "today", sp);
  const range = r.key;
  const { from, to } = r;

  const [payments, orders] = await Promise.all([
    db.payment.findMany({
      where: { createdAt: { gte: from, lt: to } },
      include: { createdBy: { select: { name: true } }, order: { include: { vehicle: { include: { customer: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
    db.workOrder.findMany({ include: { items: true, payments: true } }),
  ]);

  const collected = round2(payments.reduce((t, p) => t + p.amount, 0));
  const byMethod = METHODS.map((m) => ({
    m, label: METHOD_LABEL[m],
    total: round2(payments.filter((p) => p.method === m).reduce((t, p) => t + p.amount, 0)),
    n: payments.filter((p) => p.method === m).length,
  }));
  const owing = orders
    .map((o) => balanceOf(orderTotal(o.items), o.payments))
    .filter((b) => b > 0.004);
  const receivable = round2(owing.reduce((t, b) => t + b, 0));

  const label = rangeLabel(r);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold">Caja</h1>
        <p className="text-muted mt-1">{label}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Link key={p.key} href={`/cash?range=${p.key}`}
            className={`rounded-full px-3.5 sm:px-4 py-2 sm:py-1.5 text-sm whitespace-nowrap ${range === p.key ? "bg-accent text-white" : "bg-surface text-muted"}`}>
            {p.label}
          </Link>
        ))}
      </div>

      {range === "custom" && (
        <form className="card p-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="range" value="custom" />
          <div><label className="label" htmlFor="from">Desde</label><input id="from" name="from" type="date" className="input" defaultValue={r.fromStr} /></div>
          <div><label className="label" htmlFor="to">Hasta</label><input id="to" name="to" type="date" className="input" defaultValue={r.toStr} /></div>
          <button className="btn">Ver</button>
        </form>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="card p-5">
          <p className="text-sm text-muted">Cobrado</p>
          <p className="text-3xl sm:text-4xl font-semibold mt-2 text-[#248a3d]">{money(collected)}</p>
          <p className="text-sm text-muted mt-1">{payments.length} pago(s)</p>
        </div>
        <Link href="/orders?debt=1" className="card p-5 hover:scale-[1.01] transition-transform">
          <p className="text-sm text-muted">Por cobrar (total)</p>
          <p className={`text-3xl sm:text-4xl font-semibold mt-2 ${receivable > 0 ? "text-danger" : ""}`}>{money(receivable)}</p>
          <p className="text-sm text-muted mt-1">{owing.length} orden(es) con saldo ›</p>
        </Link>
      </div>

      <section className="card overflow-hidden">
        <h2 className="px-5 pt-5 pb-2 text-lg font-semibold">Por método de pago</h2>
        {byMethod.map((b) => (
          <div key={b.m} className="row flex items-center justify-between px-5 py-3">
            <span>{b.label} <span className="text-sm text-muted">· {b.n}</span></span>
            <span className="font-medium">{money(b.total)}</span>
          </div>
        ))}
      </section>

      <section className="card overflow-hidden">
        <h2 className="px-5 pt-5 pb-2 text-lg font-semibold">Pagos del período</h2>
        {payments.length === 0 && <p className="px-5 pb-5 text-muted">No hay pagos en este período.</p>}
        {payments.map((p) => (
          <Link key={p.id} href={`/orders/${p.orderId}`} className="row flex items-center justify-between gap-3 px-5 py-3 hover:bg-bg transition-colors">
            <div className="min-w-0">
              <p className="font-medium truncate">
                <span className="text-muted font-normal">#{p.order.number}</span> {p.order.vehicle.customer.name}
              </p>
              <p className="text-sm text-muted truncate">
                {p.createdAt.toLocaleString("es-CR", { timeZone: "America/Costa_Rica", dateStyle: "short", timeStyle: "short" })} · {isMethod(p.method) ? METHOD_LABEL[p.method] : p.method}
                {p.note ? ` · ${p.note}` : ""}{p.createdBy ? ` · ${p.createdBy.name}` : ""}
              </p>
            </div>
            <span className="font-semibold shrink-0">{money(p.amount)}</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
