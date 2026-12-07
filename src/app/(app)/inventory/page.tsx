import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { money } from "@/lib/orders";

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ q?: string; low?: string }> }) {
  await requireUser();
  const { q = "", low } = await searchParams;
  const all = await db.part.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { code: { contains: q.toUpperCase(), mode: "insensitive" } }] } : undefined,
    orderBy: { name: "asc" },
  });
  const isLow = (p: { stock: number; minStock: number }) => p.stock <= p.minStock;
  const parts = low ? all.filter(isLow) : all;
  const lowCount = all.filter(isLow).length;
  const chip = (href: string, label: string, active: boolean) => (
    <Link href={href} className={`rounded-full px-3.5 sm:px-4 py-2 sm:py-1.5 text-sm whitespace-nowrap ${active ? "bg-accent text-white" : "bg-surface text-muted"}`}>{label}</Link>
  );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-semibold">Inventario</h1>
        <Link href="/inventory/new" className="btn">Nueva pieza</Link>
      </div>
      <form className="space-y-3">
        <input name="q" defaultValue={q} placeholder="Buscar por nombre o código" className="input sm:max-w-sm" />
        {low && <input type="hidden" name="low" value="1" />}
      </form>
      <div className="flex gap-2">
        {chip(`/inventory${q ? `?q=${encodeURIComponent(q)}` : ""}`, "Todas", !low)}
        {chip(`/inventory?low=1${q ? `&q=${encodeURIComponent(q)}` : ""}`, `Stock bajo${lowCount ? ` (${lowCount})` : ""}`, !!low)}
      </div>
      <div className="card overflow-hidden">
        {parts.length === 0 && <p className="p-6 text-muted">No hay piezas.</p>}
        {parts.map((p) => (
          <Link key={p.id} href={`/inventory/${p.id}`} className="row flex items-center justify-between gap-3 px-4 sm:px-6 py-4 hover:bg-bg transition-colors">
            <div className="min-w-0">
              <p className="font-medium truncate">{p.name}</p>
              <p className="text-sm text-muted truncate"><span className="font-mono">{p.code}</span> · {money(p.price)}</p>
            </div>
            <span className={`text-sm font-medium rounded-full px-3 py-1 shrink-0 ${
              p.stock === 0 ? "bg-danger/15 text-danger" : isLow(p) ? "bg-[#ff9f0a]/15 text-[#ff9f0a]" : "bg-bg text-muted"}`}>
              {p.stock === 0 ? "Agotado" : `${p.stock} en stock`}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
