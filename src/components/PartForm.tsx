"use client";

import Link from "next/link";
import { useKeepForm } from "@/lib/useKeepForm";
import { Field } from "./Field";
import type { FormState } from "@/lib/validators";

type Act = (s: FormState, fd: FormData) => Promise<FormState>;
type P = { code: string; name: string; cost: number; price: number; stock: number; minStock: number };

export function PartForm({ action, part, cancelHref }: { action: Act; part?: P; cancelHref: string }) {
  const { state, pending, formProps } = useKeepForm(action);
  const fe = state?.fieldErrors;
  return (
    <form {...formProps} className="card p-5 sm:p-6 space-y-4 max-w-xl">
      <Field label="Código" name="code" required defaultValue={part?.code} errors={fe?.code} autoComplete="off" />
      <Field label="Nombre" name="name" required defaultValue={part?.name} errors={fe?.name} />
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-4">
        <Field label="Costo" name="cost" type="number" step="1" required defaultValue={part?.cost ?? 0} errors={fe?.cost} />
        <Field label="Precio de venta" name="price" type="number" step="1" required defaultValue={part?.price} errors={fe?.price} />
        <Field label="Existencias" name="stock" type="number" required defaultValue={part?.stock ?? 0} errors={fe?.stock} />
        <Field label="Avisar si quedan" name="minStock" type="number" required defaultValue={part?.minStock ?? 0} errors={fe?.minStock} />
      </div>
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      <div className="flex gap-3">
        <button className="btn" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>
        <Link href={cancelHref} className="btn btn-ghost">Volver</Link>
      </div>
    </form>
  );
}

export function StockEntryForm({ action }: { action: Act }) {
  const { state, pending, formProps } = useKeepForm(action, { resetOnSuccess: true });
  return (
    <form {...formProps} className="flex items-start gap-3">
      <div className="flex-1">
        <Field label="Unidades que entran" name="quantity" type="number" required defaultValue={1} errors={state?.fieldErrors?.quantity} />
      </div>
      <button className="btn mt-[1.4rem]" disabled={pending}>{pending ? "…" : "Registrar entrada"}</button>
    </form>
  );
}
