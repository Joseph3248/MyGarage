"use client";

import { useKeepForm } from "@/lib/useKeepForm";
import { Field } from "./Field";
import { METHODS, METHOD_LABEL } from "@/lib/payments";
import type { FormState } from "@/lib/validators";

type Act = (s: FormState, fd: FormData) => Promise<FormState>;

export function PaymentForm({ action, balance }: { action: Act; balance: number }) {
  const { state, pending, formProps } = useKeepForm(action, { resetOnSuccess: true });
  const fe = state?.fieldErrors;
  return (
    <form {...formProps} className="p-4 sm:p-5 space-y-3 border-t border-line">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Monto" name="amount" type="number" step="1" required defaultValue={balance} errors={fe?.amount} />
        <div>
          <label className="label" htmlFor="method">Método</label>
          <select id="method" name="method" className="input" defaultValue="CASH">
            {METHODS.map((m) => <option key={m} value={m}>{METHOD_LABEL[m]}</option>)}
          </select>
          {fe?.method?.[0] && <p className="text-sm mt-1 ml-1 text-danger">{fe.method[0]}</p>}
        </div>
      </div>
      <Field label="Nota (opcional)" name="note" errors={fe?.note} placeholder="Ej.: abono, referencia de transferencia" />
      <button className="btn w-full" disabled={pending}>{pending ? "Registrando…" : "Registrar pago"}</button>
    </form>
  );
}
