import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export default async function VehiclesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireUser();
  const { q = "" } = await searchParams;
  const vehicles = await db.vehicle.findMany({
    where: q ? { OR: [{ plate: { contains: q.toUpperCase(), mode: "insensitive" } }, { brand: { contains: q, mode: "insensitive" } }, { model: { contains: q, mode: "insensitive" } }, { customer: { name: { contains: q, mode: "insensitive" } } }, { customer: { idNumber: { contains: q.toUpperCase(), mode: "insensitive" } } }] } : undefined,
    include: { customer: true },
    orderBy: { plate: "asc" },
  });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-semibold">Vehículos</h1>
        <Link href="/vehicles/new" className="btn">Nuevo vehículo</Link>
      </div>
      <form><input name="q" defaultValue={q} placeholder="Buscar por placa, marca, modelo o cliente" className="input sm:max-w-sm" /></form>
      <div className="card overflow-hidden">
        {vehicles.length === 0 && <p className="p-6 text-muted">No hay vehículos.</p>}
        {vehicles.map((v) => (
          <Link key={v.id} href={`/vehicles/${v.id}`} className="row flex items-center justify-between px-6 py-4 hover:bg-bg transition-colors">
            <div>
              <p className="font-medium">{v.brand} {v.model} <span className="text-muted font-normal">{v.year}</span></p>
              <p className="text-sm text-muted">{v.customer.name}</p>
            </div>
            <span className="font-mono text-sm bg-bg rounded-lg px-3 py-1">{v.plate}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
