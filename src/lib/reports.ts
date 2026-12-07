import { db } from "./db";
import { addDaysStr, ymd } from "./agenda";
import { orderTotal } from "./orders";
import { balanceOf, round2 } from "./payments";
import type { Range } from "./range";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

export type Bucket = { key: string; label: string; value: number };

export async function buildReport(r: Range) {
  const [orders, payments, open] = await Promise.all([
    // Órdenes abiertas en el período (facturado = lo que se vendió, se haya cobrado o no)
    db.workOrder.findMany({
      where: { createdAt: { gte: r.from, lt: r.to } },
      include: { items: { include: { part: { select: { cost: true } } } }, mechanic: { select: { id: true, name: true } } },
    }),
    db.payment.findMany({ where: { createdAt: { gte: r.from, lt: r.to } }, select: { amount: true, createdAt: true } }),
    // Deuda actual: todas las órdenes, sin importar la fecha
    db.workOrder.findMany({
      include: { items: true, payments: true, vehicle: { include: { customer: { select: { id: true, name: true } } } } },
    }),
  ]);

  // --- Totales ---
  const billed = round2(orders.reduce((t, o) => t + orderTotal(o.items), 0));
  const partsCost = round2(
    orders.reduce((t, o) => t + o.items.reduce((s, i) => s + (i.part ? i.part.cost * i.quantity : 0), 0), 0),
  );
  const collected = round2(payments.reduce((t, p) => t + p.amount, 0));

  // --- Servicios y piezas más vendidos ---
  const byItem = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const o of orders) {
    for (const i of o.items) {
      const k = norm(i.description);
      const cur = byItem.get(k) ?? { name: i.description, qty: 0, revenue: 0 };
      cur.qty += i.quantity;
      cur.revenue += i.quantity * i.unitPrice;
      byItem.set(k, cur);
    }
  }
  const topItems = [...byItem.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 8)
    .map((x) => ({ ...x, revenue: round2(x.revenue) }));

  // --- Por mecánico ---
  const byMech = new Map<string, { name: string; orders: number; billed: number }>();
  for (const o of orders) {
    const k = o.mechanic?.id ?? "none";
    const cur = byMech.get(k) ?? { name: o.mechanic?.name ?? "Sin asignar", orders: 0, billed: 0 };
    cur.orders += 1;
    cur.billed += orderTotal(o.items);
    byMech.set(k, cur);
  }
  const mechanics = [...byMech.values()].sort((a, b) => b.billed - a.billed).map((m) => ({ ...m, billed: round2(m.billed) }));

  // --- Clientes con más deuda (hoy) ---
  const debt = new Map<string, { id: string; name: string; owed: number; orders: number }>();
  for (const o of open) {
    const b = balanceOf(orderTotal(o.items), o.payments);
    if (b <= 0.004) continue;
    const c = o.vehicle.customer;
    const cur = debt.get(c.id) ?? { id: c.id, name: c.name, owed: 0, orders: 0 };
    cur.owed += b;
    cur.orders += 1;
    debt.set(c.id, cur);
  }
  const debtors = [...debt.values()].sort((a, b) => b.owed - a.owed).slice(0, 8).map((d) => ({ ...d, owed: round2(d.owed) }));
  const totalDebt = round2([...debt.values()].reduce((t, d) => t + d.owed, 0));

  return {
    orders: orders.length,
    billed, partsCost, profit: round2(billed - partsCost), collected,
    avgTicket: orders.length ? round2(billed / orders.length) : 0,
    topItems, mechanics, debtors, totalDebt, debtOrders: [...debt.values()].reduce((t, d) => t + d.orders, 0),
    chart: chartBuckets(r, payments),
  };
}

/** Cobrado por día (o por mes si el período pasa de 62 días). */
function chartBuckets(r: Range, payments: { amount: number; createdAt: Date }[]): Bucket[] {
  const monthly = r.days > 62;
  const keyOf = (d: Date) => (monthly ? ymd(d).slice(0, 7) : ymd(d));
  const sums = new Map<string, number>();
  for (const p of payments) sums.set(keyOf(p.createdAt), (sums.get(keyOf(p.createdAt)) ?? 0) + p.amount);

  const out: Bucket[] = [];
  if (monthly) {
    const months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    let cur = r.fromStr.slice(0, 7);
    const last = r.toStr.slice(0, 7);
    while (cur <= last) {
      out.push({ key: cur, label: months[Number(cur.slice(5)) - 1], value: round2(sums.get(cur) ?? 0) });
      const y = Number(cur.slice(0, 4)), m = Number(cur.slice(5));
      cur = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
    }
  } else {
    for (let d = r.fromStr; d <= r.toStr; d = addDaysStr(d, 1)) {
      out.push({ key: d, label: d.slice(8), value: round2(sums.get(d) ?? 0) });
    }
  }
  return out;
}
