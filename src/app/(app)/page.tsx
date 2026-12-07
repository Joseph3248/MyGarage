import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { dayRange, todayCR } from "@/lib/agenda";
import { currentKm, reminderState } from "@/lib/reminders";

export default async function Home() {
  const user = await requireUser();
  const [customers, vehicles, open, ready, parts, reminders, todayAppts] = await Promise.all([
    db.customer.count(), db.vehicle.count(),
    db.workOrder.count({ where: { status: { in: ["PENDING", "IN_PROGRESS"] } } }),
    db.workOrder.count({ where: { status: "READY" } }),
    db.part.findMany({ select: { stock: true, minStock: true } }),
    db.reminder.findMany({ where: { doneAt: null }, include: { vehicle: { select: { orders: { select: { mileage: true } } } } } }),
    db.appointment.count({ where: { startsAt: dayRange(todayCR()), status: "SCHEDULED" } }),
  ]);
  const due = reminders.filter((r) => reminderState(r, currentKm(r.vehicle.orders)) !== "OK").length;
  const lowStock = parts.filter((p) => p.stock <= p.minStock).length;
  const stats = [
    { label: "Órdenes abiertas", value: open, href: "/orders" },
    { label: "Listas para entregar", value: ready, href: "/orders?status=READY" },
    { label: "Citas de hoy", value: todayAppts, href: "/appointments" },
    { label: "Servicios por avisar", value: due, href: "/reminders", warn: due > 0 },
    { label: "Stock bajo", value: lowStock, href: "/inventory?low=1", warn: lowStock > 0 },
    { label: "Clientes", value: customers, href: "/customers" },
    { label: "Vehículos", value: vehicles, href: "/vehicles" },
  ];
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl sm:text-4xl font-semibold">Hola, {user.name.split(" ")[0]}</h1>
        <p className="text-muted mt-1">
          {user.role === "ADMIN" ? "Administrador" : "Mecánico"} · Resumen del taller
        </p>
      </div>
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="card p-5 hover:scale-[1.01] transition-transform max-sm:last:odd:col-span-2">
            <p className="text-muted text-sm">{s.label}</p>
            <p className={`text-4xl sm:text-5xl font-semibold mt-2 ${s.warn ? "text-[#ff9f0a]" : ""}`}>{s.value}</p>
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3">
        <Link href="/orders/new" className="btn col-span-2 sm:col-span-1">Nueva orden</Link>
        <Link href="/customers/new" className="btn btn-ghost">Nuevo cliente</Link>
        <Link href="/vehicles/new" className="btn btn-ghost">Nuevo vehículo</Link>
      </div>
    </div>
  );
}
