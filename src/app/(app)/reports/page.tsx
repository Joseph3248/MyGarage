import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { money } from "@/lib/orders";
import { rangeLabel, resolveRange } from "@/lib/range";
import { buildReport } from "@/lib/reports";

type SP = { range?: string; from?: string; to?: string };

const KEYS = ["month", "lastmonth", "quarter", "year", "custom"] as const;
const PRESETS = [
  { key: "month", label: "Este mes" },
  { key: "lastmonth", label: "Mes anterior" },
  { key: "quarter", label: "3 meses" },
  { key: "year", label: "Este año" },
  { key: "custom", label: "Personalizado" },
] as const;

export default async function ReportsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const r = resolveRange(KEYS, "month", await searchParams);
  const rep = await buildReport(r);

  const max = Math.max(...rep.chart.map((b) => b.value), 1);
  const topMax = Math.max(...rep.topItems.map((i) => i.revenue), 1);
  const margin = rep.billed > 0 ? Math.round((rep.profit / rep.billed) * 100) : 0;
  const mid = rep.chart[Math.floor(rep.chart.length / 2)];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold">Reportes</h1>
        <p className="text-muted mt-1">{rangeLabel(r)}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Link key={p.key} href={`/reports?range=${p.key}`}
            className={`rounded-full px-3.5 sm:px-4 py-2 sm:py-1.5 text-sm whitespace-nowrap ${r.key === p.key ? "bg-accent text-white" : "bg-surface text-muted"}`}>
            {p.label}
          </Link>
        ))}
      </div>

      {r.key === "custom" && (
        <form className="card p-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="range" value="custom" />
          <div><label className="label" htmlFor="from">Desde</label><input id="from" name="from" type="date" className="input" defaultValue={r.fromStr} /></div>
          <div><label className="label" htmlFor="to">Hasta</label><input id="to" name="to" type="date" className="input" defaultValue={r.toStr} /></div>
          <button className="btn">Ver</button>
        </form>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="card p-4 sm:p-5 min-w-0">
          <p className="text-sm text-muted">Cobrado</p>
          <p className="text-2xl sm:text-3xl font-semibold mt-2 text-[#248a3d] break-words">{money(rep.collected)}</p>
          <p className="text-xs sm:text-sm text-muted mt-1">Dinero que entró</p>
        </div>
        <div className="card p-4 sm:p-5 min-w-0">
          <p className="text-sm text-muted">Facturado</p>
          <p className="text-2xl sm:text-3xl font-semibold mt-2 break-words">{money(rep.billed)}</p>
          <p className="text-xs sm:text-sm text-muted mt-1">{rep.orders} orden(es) abiertas</p>
        </div>
        <div className="card p-4 sm:p-5 min-w-0">
          <p className="text-sm text-muted">Ganancia estimada</p>
          <p className="text-2xl sm:text-3xl font-semibold mt-2 break-words">{money(rep.profit)}</p>
          <p className="text-xs sm:text-sm text-muted mt-1">{rep.billed > 0 ? `${margin}% de lo facturado` : "Sin ventas"}</p>
        </div>
        <div className="card p-4 sm:p-5 min-w-0">
          <p className="text-sm text-muted">Ticket promedio</p>
          <p className="text-2xl sm:text-3xl font-semibold mt-2 break-words">{money(rep.avgTicket)}</p>
          <p className="text-xs sm:text-sm text-muted mt-1">Por orden</p>
        </div>
      </div>

      <section className="card p-5 sm:p-6 space-y-3">
        <h2 className="text-lg font-semibold">Cobrado por {rep.chart.length > 0 && r.days > 62 ? "mes" : "día"}</h2>
        {rep.collected === 0 ? (
          <p className="text-sm text-muted">No hay pagos en este período.</p>
        ) : (
          <>
            <div role="img" aria-label={`Cobrado por ${r.days > 62 ? "mes" : "día"}: total ${money(rep.collected)}`}
              className="flex items-end gap-px sm:gap-1 h-40">
              {rep.chart.map((b) => (
                <div key={b.key} className="flex-1 min-w-0 h-full flex items-end" title={`${b.key}: ${money(b.value)}`}>
                  <div className="w-full rounded-t-sm bg-accent" style={{ height: b.value > 0 ? `${Math.max(3, (b.value / max) * 100)}%` : "2px", opacity: b.value > 0 ? 1 : 0.25 }} />
                </div>
              ))}
            </div>
            <div className="flex justify-between text-xs text-muted">
              <span>{rep.chart[0].label}</span>
              {rep.chart.length > 2 && <span>{mid.label}</span>}
              <span>{rep.chart[rep.chart.length - 1].label}</span>
            </div>
            <p className="text-xs text-muted">{r.days > 62 ? "Mes" : "Día"} más alto: {money(max)}</p>
          </>
        )}
      </section>

      <section className="card overflow-hidden">
        <h2 className="px-5 pt-5 pb-2 text-lg font-semibold">Lo más vendido</h2>
        {rep.topItems.length === 0 && <p className="px-5 pb-5 text-sm text-muted">No hay ventas en este período.</p>}
        {rep.topItems.map((i) => (
          <div key={i.name} className="row px-5 py-3 space-y-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-medium min-w-0 break-words">{i.name}</p>
              <p className="font-semibold shrink-0">{money(i.revenue)}</p>
            </div>
            <div className="h-1.5 rounded-full bg-bg overflow-hidden"><div className="h-full rounded-full bg-accent" style={{ width: `${(i.revenue / topMax) * 100}%` }} /></div>
            <p className="text-xs text-muted">{i.qty} unidad(es)</p>
          </div>
        ))}
      </section>

      <section className="card overflow-hidden">
        <h2 className="px-5 pt-5 pb-2 text-lg font-semibold">Por mecánico</h2>
        {rep.mechanics.length === 0 && <p className="px-5 pb-5 text-sm text-muted">No hay órdenes en este período.</p>}
        {rep.mechanics.map((m) => (
          <div key={m.name} className="row flex items-center justify-between gap-3 px-5 py-3">
            <div className="min-w-0">
              <p className="font-medium break-words">{m.name}</p>
              <p className="text-sm text-muted">{m.orders} orden(es)</p>
            </div>
            <p className="font-semibold shrink-0">{money(m.billed)}</p>
          </div>
        ))}
      </section>

      <section className="card overflow-hidden">
        <h2 className="px-5 pt-5 pb-1 text-lg font-semibold">Clientes con deuda</h2>
        <p className="px-5 pb-2 text-sm text-muted">
          Al día de hoy, sin importar el período: {money(rep.totalDebt)} en {rep.debtOrders} orden(es).
        </p>
        {rep.debtors.length === 0 && <p className="px-5 pb-5 text-sm text-muted">Nadie debe nada. 🎉</p>}
        {rep.debtors.map((d) => (
          <Link key={d.id} href={`/customers/${d.id}`} className="row flex items-center justify-between gap-3 px-5 py-3 hover:bg-bg transition-colors">
            <div className="min-w-0">
              <p className="font-medium break-words">{d.name}</p>
              <p className="text-sm text-muted">{d.orders} orden(es)</p>
            </div>
            <p className="font-semibold text-danger shrink-0">{money(d.owed)}</p>
          </Link>
        ))}
      </section>

      <p className="text-xs text-muted">
        Facturado = total de las órdenes abiertas en el período, estén cobradas o no. Ganancia estimada = facturado menos el costo
        actual de los repuestos del inventario; los servicios sin repuesto se cuentan completos, y no se descuentan sueldos ni gastos del taller.
      </p>
    </div>
  );
}
