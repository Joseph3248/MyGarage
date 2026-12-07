"use client";

import Link from "next/link";
import { useKeepForm } from "@/lib/useKeepForm";
import { Field } from "./Field";
import type { FormState } from "@/lib/validators";

type Act = (s: FormState, fd: FormData) => Promise<FormState>;

export function ServiceForm({ action, service }: { action: Act; service?: { name: string; price: number } }) {
  const { state, pending, formProps } = useKeepForm(action);
  const fe = state?.fieldErrors;
  return (
    <form {...formProps} className="card p-5 sm:p-6 space-y-4 max-w-xl">
      <Field label="Nombre del servicio" name="name" required defaultValue={service?.name} errors={fe?.name} placeholder="Cambio de aceite" autoComplete="off" />
      <Field label="Precio (₡)" name="price" type="number" step="1" required defaultValue={service?.price} errors={fe?.price} placeholder="25000" />
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      <div className="flex gap-3">
        <button className="btn" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>
        <Link href="/services" className="btn btn-ghost">Volver</Link>
      </div>
    </form>
  );
}
