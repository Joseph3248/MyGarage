"use client";

import { useKeepForm } from "@/lib/useKeepForm";
import Link from "next/link";
import { Field } from "./Field";
import type { FormState } from "@/lib/validators";

type V = { customerId: string; plate: string; brand: string; model: string; year: number; color: string | null; notes: string | null };

export function VehicleForm({
  action, vehicle, customers, defaultCustomerId, cancelHref,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  vehicle?: V; customers: { id: string; name: string }[]; defaultCustomerId?: string; cancelHref: string;
}) {
  const { state, pending, formProps } = useKeepForm(action);
  const fe = state?.fieldErrors;
  return (
    <form {...formProps} className="card p-5 sm:p-6 space-y-4 max-w-xl">
      <div>
        <label className="label" htmlFor="customerId">Cliente</label>
        <select id="customerId" name="customerId" required className="input"
          defaultValue={vehicle?.customerId ?? defaultCustomerId ?? ""}>
          <option value="" disabled>Selecciona…</option>
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {fe?.customerId?.[0] && <p className="text-sm mt-1 ml-1 text-danger">{fe.customerId[0]}</p>}
      </div>
      <Field label="Placa" name="plate" required defaultValue={vehicle?.plate} errors={fe?.plate} />
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-4">
        <Field label="Marca" name="brand" required defaultValue={vehicle?.brand} errors={fe?.brand} />
        <Field label="Modelo" name="model" required defaultValue={vehicle?.model} errors={fe?.model} />
        <Field label="Año" name="year" type="number" required defaultValue={vehicle?.year} errors={fe?.year} />
        <Field label="Color" name="color" defaultValue={vehicle?.color} errors={fe?.color} />
      </div>
      <div>
        <label className="label" htmlFor="notes">Notas</label>
        <textarea id="notes" name="notes" rows={3} className="input" defaultValue={vehicle?.notes ?? ""} />
      </div>
      <div className="flex gap-3">
        <button className="btn" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>
        <Link href={cancelHref} className="btn btn-ghost">Cancelar</Link>
      </div>
    </form>
  );
}
