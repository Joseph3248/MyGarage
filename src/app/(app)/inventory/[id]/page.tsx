import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { PartForm, StockEntryForm } from "@/components/PartForm";
import { addStock, deletePart, updatePart } from "../actions";

export default async function PartPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const part = await db.part.findUnique({ where: { id } });
  if (!part) notFound();
  const low = part.stock <= part.minStock;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 max-w-xl">
        <div>
          <Link href="/inventory" className="text-accent text-sm inline-block py-2 pr-4 -my-1">‹ Inventario</Link>
          <h1 className="text-2xl sm:text-3xl font-semibold mt-1">{part.name}</h1>
          <p className="text-muted font-mono text-sm">{part.code}</p>
        </div>
        <div className="text-right">
          <p className={`text-3xl font-semibold ${part.stock === 0 ? "text-danger" : low ? "text-[#ff9f0a]" : ""}`}>{part.stock}</p>
          <p className="text-sm text-muted">{part.stock === 0 ? "agotado" : low ? "stock bajo" : "en stock"}</p>
        </div>
      </div>

      <section className="card p-5 sm:p-6 max-w-xl space-y-3">
        <h2 className="text-lg font-semibold">Entrada de mercancía</h2>
        <StockEntryForm action={addStock.bind(null, id)} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Datos de la pieza</h2>
        <PartForm action={updatePart.bind(null, id)} part={part} cancelHref="/inventory" />
      </section>

      {user.role === "ADMIN" && (
        <ConfirmDelete action={deletePart.bind(null, id)} what={`la pieza ${part.name}`} label="Eliminar pieza" />
      )}
    </div>
  );
}
