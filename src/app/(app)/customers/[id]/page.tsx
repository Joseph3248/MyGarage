import Link from "next/link";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { money, orderTotal } from "@/lib/orders";
import { balanceOf, round2 } from "@/lib/payments";
import { deleteCustomer } from "../../actions";

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const c = await db.customer.findUnique({ where: { id }, include: { vehicles: { orderBy: { plate: "asc" } } } });
  if (!c) notFound();
  const orders = await db.workOrder.findMany({
    where: { vehicle: { customerId: id } },
    include: { items: true, payments: true },
  });
  const owed = round2(orders.reduce((t, o) => t + Math.max(0, balanceOf(orderTotal(o.items), o.payments)), 0));
  const hasPayments = orders.some((o) => o.payments.length > 0);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/customers" className="text-accent text-sm inline-block py-2 pr-4 -my-1">‹ Clientes</Link>
          <h1 className="text-2xl sm:text-3xl font-semibold mt-1">{c.name}</h1>
          <p className="text-muted">{c.idNumber ? `Cédula ${c.idNumber} · ` : "Sin cédula · "}{c.phone}{c.email ? ` · ${c.email}` : ""}</p>
          {c.notes && <p className="mt-2 text-sm">{c.notes}</p>}
        </div>
        <div className="flex gap-2">
          <Link href={`/customers/${c.id}/edit`} className="btn btn-ghost">Editar</Link>
          {user.role === "ADMIN" && !hasPayments && (
            <ConfirmDelete action={deleteCustomer.bind(null, c.id)} what={`a ${c.name} con sus vehículos y órdenes`} />
          )}
        </div>
      </div>
      {owed > 0.004 && (
        <Link href="/orders?debt=1" className="card p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted">Saldo pendiente de este cliente</p>
            <p className="text-2xl font-semibold text-danger">{money(owed)}</p>
          </div>
          <span className="text-sm text-muted">Ver órdenes con saldo ›</span>
        </Link>
      )}
      {user.role === "ADMIN" && hasPayments && (
        <p className="text-sm text-muted">Este cliente tiene pagos registrados, por eso no se puede eliminar.</p>
      )}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Vehículos</h2>
          <Link href={`/vehicles/new?customerId=${c.id}`} className="btn">Agregar vehículo</Link>
        </div>
        <div className="card overflow-hidden">
          {c.vehicles.length === 0 && <p className="p-6 text-muted">Sin vehículos registrados.</p>}
          {c.vehicles.map((v) => (
            <Link key={v.id} href={`/vehicles/${v.id}`} className="row flex items-center justify-between px-6 py-4 hover:bg-bg transition-colors">
              <div>
                <p className="font-medium">{v.brand} {v.model} <span className="text-muted font-normal">{v.year}</span></p>
                <p className="text-sm text-muted">{v.color ?? "—"}</p>
              </div>
              <span className="font-mono text-sm bg-bg rounded-lg px-3 py-1">{v.plate}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
