"use client";

import { useKeepForm } from "@/lib/useKeepForm";
import Link from "next/link";
import { Field } from "./Field";
import type { FormState } from "@/lib/validators";

type C = { name: string; idNumber: string | null; phone: string; email: string | null; notes: string | null };

export function CustomerForm({
  action, customer, cancelHref,
}: { action: (s: FormState, fd: FormData) => Promise<FormState>; customer?: C; cancelHref: string }) {
  const { state, pending, formProps } = useKeepForm(action);
  const fe = state?.fieldErrors;
  return (
    <form {...formProps} className="card p-5 sm:p-6 space-y-4 max-w-xl">
      <Field label="Nombre" name="name" required defaultValue={customer?.name} errors={fe?.name} />
      <Field label="Cédula" name="idNumber" required defaultValue={customer?.idNumber} errors={fe?.idNumber} autoComplete="off" />
      <Field label="Teléfono" name="phone" type="tel" required defaultValue={customer?.phone} errors={fe?.phone} />
      <Field label="Correo (opcional)" name="email" type="email" defaultValue={customer?.email} errors={fe?.email} />
      <div>
        <label className="label" htmlFor="notes">Notas</label>
        <textarea id="notes" name="notes" rows={3} className="input" defaultValue={customer?.notes ?? ""} />
      </div>
      <div className="flex gap-3">
        <button className="btn" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>
        <Link href={cancelHref} className="btn btn-ghost">Cancelar</Link>
      </div>
    </form>
  );
}
