import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { ACTION_LABEL } from "@/lib/audit";

export default async function SecurityPage() {
  await requireAdmin();
  const logs = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="space-y-8">
      <h1 className="text-2xl sm:text-3xl font-semibold">Seguridad</h1>

      <section className="card p-5 sm:p-6 space-y-3">
        <div>
          <h2 className="text-lg font-semibold">Copia de tus datos</h2>
          <p className="text-sm text-muted mt-1">
            Descarga un archivo con clientes, vehículos, órdenes, pagos e inventario y guárdalo fuera de la nube (tu computadora,
            USB o Drive). Hazlo cada semana o antes de cambios grandes.
          </p>
        </div>
        <a href="/security/export" download className="btn">Descargar copia ahora</a>
        <p className="text-xs text-muted">No incluye contraseñas. Las fotos están aparte, en Supabase Storage.</p>
      </section>

      <section className="card overflow-hidden">
        <h2 className="px-5 sm:px-6 pt-5 pb-1 text-lg font-semibold">Actividad reciente</h2>
        <p className="px-5 sm:px-6 pb-3 text-sm text-muted">Acciones sensibles: borrados, pagos, cambios de rol y contraseñas, copias de datos. Últimas 100.</p>
        {logs.length === 0 && <p className="px-5 sm:px-6 pb-5 text-sm text-muted">Sin actividad registrada todavía.</p>}
        {logs.map((l) => (
          <div key={l.id} className="row px-4 sm:px-6 py-3">
            <p className="font-medium">{ACTION_LABEL[l.action] ?? l.action}</p>
            <p className="text-sm break-words">{l.detail}</p>
            <p className="text-xs text-muted mt-0.5" suppressHydrationWarning>
              {l.userName} · {l.createdAt.toLocaleString("es-CR", { dateStyle: "medium", timeStyle: "short" })}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
