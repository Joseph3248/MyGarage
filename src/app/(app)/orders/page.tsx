import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { STATUSES, STATUS_LABEL, isStatus, money, orderTotal } from "@/lib/orders";
import { balanceOf, payState } from "@/lib/payments";
import { StatusBadge } from "@/components/StatusBadge";
import { PayBadge } from "@/components/PayBadge";

type Filters = { status: string; mine: boolean; debt: boolean };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; mine?: string; debt?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const f: Filters = { status: isStatus(sp.status ?? "") ? sp.status! : "", mine: !!sp.mine, debt: !!sp.debt };

  const found = await db.workOrder.findMany({
    where: {
      ...(f.status ? { status: f.status } : {}),
      ...(f.mine ? { mechanicId: user.id } : {}),
    },
    include: { vehicle: { include: { customer: true } }, mechanic: true, items: true, payments: true },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  const rows = found
    .map((o) => {
      const total = orderTotal(o.items);
      return { o, total, balance: balanceOf(total, o.payments), pay: payState(total, o.payments) };
    })
    .filter((r) => !f.debt || r.balance > 0.004)
    .slice(0, 200);
  const debtTotal = rows.reduce((t, r) => t + Math.max(0, r.balance), 0);

  // Enlace que conserva los demás filtros y cambia solo el indicado
  const href = (change: Partial<Filters>) => {
    const n = { ...f, ...change };
    const p = new URLSearchParams();
    if (n.status) p.set("status", n.status);
    if (n.mine) p.set("mine", "1");
    if (n.debt) p.set("debt", "1");
    const s = p.toString();
    return `/orders${s ? `?${s}` : ""}`;
  };
  const chip = (to: string, label: string, active: boolean) => (
    <Link key={label} href={to}
      className={`rounded-full px-3.5 sm:px-4 py-2 sm:py-1.5 text-sm whitespace-nowrap ${active ? "bg-accent text-white" : "bg-surface text-muted"}`}>
      {label}
    </Link>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-semibold">Órdenes</h1>
        <Link href="/orders/new" className="btn">Nueva orden</Link>
      </div>
      <div className="flex flex-wrap gap-2">
        {chip(href({ status: "" }), "Todas", !f.status)}
        {STATUSES.map((s) => chip(href({ status: s }), STATUS_LABEL[s], f.status === s))}
        {chip(href({ mine: !f.mine }), "Mis órdenes", f.mine)}
        {chip(href({ debt: !f.debt }), "Con saldo", f.debt)}
      </div>
      {f.debt && <p className="text-sm text-muted">Por cobrar en estas órdenes: <strong className="text-text">{money(debtTotal)}</strong></p>}
      <div className="card overflow-hidden">
        {rows.length === 0 && <p className="p-6 text-muted">No hay órdenes.</p>}
        {rows.map(({ o, total, balance, pay }) => (
          <Link key={o.id} href={`/orders/${o.id}`} className="row flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 px-4 sm:px-6 py-4 hover:bg-bg transition-colors">
            <div className="min-w-0">
              <p className="font-medium sm:truncate">
                <span className="text-muted font-normal">#{o.number}</span> {o.vehicle.brand} {o.vehicle.model}
                <span className="font-mono text-xs bg-bg rounded-md px-2 py-0.5 ml-2">{o.vehicle.plate}</span>
              </p>
              <p className="text-sm text-muted line-clamp-2 sm:truncate">{o.vehicle.customer.name} · {o.complaint}</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:flex-col sm:items-end sm:gap-1 sm:shrink-0">
              <div className="flex items-center gap-1.5">
                <PayBadge state={pay} />
                <StatusBadge status={o.status} />
              </div>
              <span className="text-sm text-muted">
                {money(total)}
                {balance > 0.004 && pay === "PARTIAL" && <span className="text-danger"> · debe {money(balance)}</span>}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
