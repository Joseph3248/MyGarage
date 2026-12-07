"use client";

import { useKeepForm } from "@/lib/useKeepForm";
import { Field } from "./Field";
import type { FormState } from "@/lib/validators";

export function PasswordForm({ action }: { action: (s: FormState, fd: FormData) => Promise<FormState> }) {
  const { state, pending, formProps } = useKeepForm(action);
  const fe = state?.fieldErrors;
  return (
    <form {...formProps} className="card p-5 sm:p-6 space-y-4 max-w-md">
      <Field label="Contraseña actual" name="current" type="password" required autoComplete="current-password" errors={fe?.current} />
      <Field label="Contraseña nueva" name="password" type="password" required autoComplete="new-password" errors={fe?.password} />
      <Field label="Repite la contraseña nueva" name="confirm" type="password" required autoComplete="new-password" errors={fe?.confirm} />
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>{pending ? "Guardando…" : "Cambiar contraseña"}</button>
      <p className="text-xs text-muted">Al cambiarla se cierra la sesión en todos tus dispositivos.</p>
    </form>
  );
}
