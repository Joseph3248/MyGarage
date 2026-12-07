import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireUser();
  const { q = "" } = await searchParams;
  const customers = await db.customer.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { phone: { contains: q, mode: "insensitive" } }, { idNumber: { contains: q.toUpperCase(), mode: "insensitive" } }] } : undefined,
    include: { _count: { select: { vehicles: true } } },
    orderBy: { name: "asc" },
  });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-semibold">Clientes</h1>
        <Link href="/customers/new" className="btn">Nuevo cliente</Link>
      </div>
      <form><input name="q" defaultValue={q} placeholder="Buscar por nombre, cédula o teléfono" className="input sm:max-w-sm" /></form>
      <div className="card overflow-hidden">
        {customers.length === 0 && <p className="p-6 text-muted">No hay clientes.</p>}
        {customers.map((c) => (
          <Link key={c.id} href={`/customers/${c.id}`} className="row flex items-center justify-between px-6 py-4 hover:bg-bg transition-colors">
            <div>
              <p className="font-medium">{c.name}</p>
              <p className="text-sm text-muted">{c.idNumber ? `Cédula ${c.idNumber} · ` : "Sin cédula · "}{c.phone}</p>
            </div>
            <span className="text-sm text-muted">{c._count.vehicles} vehículo(s) ›</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
