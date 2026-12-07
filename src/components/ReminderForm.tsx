"use client";

import { useKeepForm } from "@/lib/useKeepForm";
import { Field } from "./Field";
import type { FormState } from "@/lib/validators";

type Act = (s: FormState, fd: FormData) => Promise<FormState>;

const DEFAULTS = ["Cambio de aceite", "Revisión de frenos", "Rotación de llantas", "Alineación y balanceo", "Revisión general", "Cambio de filtros"];

export function ReminderForm({ action, suggestions = [] }: { action: Act; suggestions?: string[] }) {
  const { state, pending, formProps } = useKeepForm(action, { resetOnSuccess: true });
  const fe = state?.fieldErrors;
  return (
    <form {...formProps} className="p-4 sm:p-5 space-y-3 border-t border-line">
      <div>
        <label className="label" htmlFor="title">Próximo servicio</label>
        <input id="title" name="title" list="reminder-titles" required className="input" placeholder="Cambio de aceite" />
        <datalist id="reminder-titles">
          {(suggestions.length ? suggestions : DEFAULTS).map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        {fe?.title?.[0] && <p className="text-sm mt-1 ml-1 text-danger">{fe.title[0]}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="En cuántos meses" name="months" type="number" step="1" placeholder="6" errors={fe?.months} />
        <Field label="O a los (km más)" name="km" type="number" step="1" placeholder="5000" errors={fe?.km} />
      </div>
      <p className="text-xs text-muted">Si pones los dos, vence con lo que ocurra primero.</p>
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>{pending ? "Guardando…" : "Programar recordatorio"}</button>
    </form>
  );
}
