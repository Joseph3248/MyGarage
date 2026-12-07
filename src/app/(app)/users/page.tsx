import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { MAX_TOTAL_BYTES, MAX_TOTAL_MB, RETENTION_DAYS, photoUsage } from "@/lib/photos";
import { ResetPassword } from "@/components/ResetPassword";
import { purgePhotosNow, setUserRole } from "../actions";
import { setUserActive } from "./actions";

const mb = (b: number) => (b / 1024 / 1024).toLocaleString("es-CR", { maximumFractionDigits: 1 });

export default async function UsersPage() {
  const me = await requireAdmin();
  const [users, usage] = await Promise.all([db.user.findMany({ orderBy: { createdAt: "asc" } }), photoUsage()]);
  const pct = Math.min(100, (usage.bytes / MAX_TOTAL_BYTES) * 100);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-semibold">Usuarios</h1>
      {users.some((u) => !u.active) && (
        <p className="rounded-xl bg-[#ff9f0a]/15 text-[#b25e00] dark:text-[#ff9f0a] text-sm px-4 py-3">
          Hay usuarios esperando aprobación. No pueden entrar hasta que los apruebes.
        </p>
      )}
      <div className="card overflow-hidden">
        {users.map((u) => (
          <div key={u.id} className="row px-4 sm:px-6 py-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">{u.name}{!u.active && <span className="ml-2 text-xs font-medium rounded-full px-2.5 py-1 bg-[#ff9f0a]/15 text-[#b25e00] dark:text-[#ff9f0a]">Pendiente</span>}</p>
                <p className="text-sm text-muted break-all">{u.email}</p>
              </div>
              {u.id === me.id ? (
                <span className="text-sm text-muted">Administrador (tú)</span>
              ) : (
                <div className="flex items-center gap-3 flex-wrap">
                  <form action={setUserRole.bind(null, u.id, u.role === "ADMIN" ? "MECHANIC" : "ADMIN")} className="flex items-center gap-3">
                    <span className="text-sm text-muted">{u.role === "ADMIN" ? "Administrador" : "Mecánico"}</span>
                    <button className="btn btn-ghost !py-1.5 !text-sm">{u.role === "ADMIN" ? "Hacer mecánico" : "Hacer admin"}</button>
                  </form>
                  <form action={setUserActive.bind(null, u.id, !u.active)}>
                    <button className={`btn !py-1.5 !text-sm ${u.active ? "btn-danger" : ""}`}>{u.active ? "Desactivar" : "Aprobar"}</button>
                  </form>
                </div>
              )}
            </div>
            {u.id !== me.id && <ResetPassword id={u.id} name={u.name} />}
          </div>
        ))}
      </div>

      <section className="card p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Almacenamiento de fotos</h2>
          <p className="text-sm text-muted mt-1">
            {usage.count} foto(s) · {mb(usage.bytes)} MB de {mb(MAX_TOTAL_BYTES)} MB
          </p>
        </div>
        <div className="h-2 rounded-full bg-bg overflow-hidden" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
          <div className={`h-full rounded-full ${pct > 85 ? "bg-danger" : "bg-accent"}`} style={{ width: `${pct}%` }} />
        </div>
        <ul className="text-sm text-muted space-y-1 list-disc pl-5">
          <li>Cada foto se reduce antes de subirla (máx. 1600 px).</li>
          <li>Las fotos de órdenes <strong>entregadas</strong> hace más de {RETENTION_DAYS} días se borran solas.</li>
          <li>Tope total: {MAX_TOTAL_MB} MB. Al llegar, no se aceptan fotos nuevas hasta liberar espacio.</li>
        </ul>
        <ConfirmDelete
          action={purgePhotosNow}
          label="Liberar espacio ahora"
          what={`las fotos de órdenes entregadas hace más de ${RETENTION_DAYS} días`}
        />
      </section>
    </div>
  );
}
