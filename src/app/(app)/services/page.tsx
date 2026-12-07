import Link from "next/link";
import { db } from "@/lib/db";
import { money } from "@/lib/orders";
import { requireUser } from "@/lib/session";

export default async function ServicesPage({ searchParams }: { searchParams: Promise<{ q?: string; hidden?: string }> }) {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const { q = "", hidden } = await searchParams;
  const all = await db.service.findMany({ orderBy: { name: "asc" } });
  const hiddenCount = all.filter((s) => !s.active).length;
  const showHidden = isAdmin && !!hidden;
  const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const list = all.filter((s) => (showHidden ? !s.active : s.active) && norm(s.name).includes(norm(q)));

  const chip = (href: string, label: string, active: boolean) => (
    <Link href={href} className={`rounded-full px-3.5 sm:px-4 py-2 sm:py-1.5 text-sm whitespace-nowrap ${active ? "bg-accent text-white" : "bg-surface text-muted"}`}>{label}</Link>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold">Servicios</h1>
          <p className="text-muted mt-1">Precios fijos para agregar a una orden con un toque.</p>
        </div>
        {isAdmin && <Link href="/services/new" className="btn">Nuevo servicio</Link>}
      </div>
      <form><input name="q" defaultValue={q} placeholder="Buscar servicio" className="input sm:max-w-sm" /></form>
      {isAdmin && hiddenCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {chip("/services", "Activos", !showHidden)}
          {chip("/services?hidden=1", `Ocultos (${hiddenCount})`, showHidden)}
        </div>
      )}
      <div className="card overflow-hidden">
        {list.length === 0 && (
          <p className="p-6 text-muted">
            {all.length === 0
              ? isAdmin ? "Aún no hay servicios. Crea los que más vendes: cambio de aceite, alineación, diagnóstico…" : "Aún no hay servicios. Pide a un administrador que los cree."
              : "No hay servicios que coincidan."}
          </p>
        )}
        {list.map((s) => {
          const body = (
            <>
              <p className="font-medium min-w-0 break-words">{s.name}</p>
              <span className="font-semibold shrink-0">{money(s.price)}</span>
            </>
          );
          return isAdmin ? (
            <Link key={s.id} href={`/services/${s.id}`} className="row flex items-center justify-between gap-3 px-4 sm:px-6 py-4 hover:bg-bg transition-colors">{body}</Link>
          ) : (
            <div key={s.id} className="row flex items-center justify-between gap-3 px-4 sm:px-6 py-4">{body}</div>
          );
        })}
      </div>
    </div>
  );
}
