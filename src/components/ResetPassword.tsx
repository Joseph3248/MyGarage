"use client";

import { useEffect, useState } from "react";
import { resetPassword } from "@/app/(app)/users/actions";

/** Restablecer contraseña con doble paso; la temporal se muestra una sola vez. */
export function ResetPassword({ id, name }: { id: string; name: string }) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);

  async function run() {
    setBusy(true); setError("");
    try {
      const r = await resetPassword(id);
      if (r.password) { setPass(r.password); setArmed(false); } else setError(r.error ?? "No se pudo restablecer");
    } catch { setError("No se pudo completar. Intenta de nuevo."); }
    finally { setBusy(false); }
  }

  if (pass) {
    return (
      <div className="w-full rounded-xl bg-accent/10 p-3 text-sm space-y-2">
        <p>Contraseña temporal de <strong>{name}</strong> (se muestra solo una vez):</p>
        <p className="font-mono text-base select-all break-all">{pass}</p>
        <div className="flex gap-2">
          <button type="button" className="btn btn-ghost !py-1.5 !text-sm"
            onClick={() => { navigator.clipboard?.writeText(pass); setCopied(true); }}>{copied ? "Copiada ✓" : "Copiar"}</button>
          <button type="button" className="btn btn-ghost !py-1.5 !text-sm" onClick={() => setPass("")}>Listo</button>
        </div>
        <p className="text-xs text-muted">Entrégasela por un medio seguro y pídele que la cambie en Mi cuenta.</p>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {!armed ? (
        <button type="button" className="btn btn-ghost !py-1.5 !text-sm" onClick={() => setArmed(true)}>Restablecer contraseña</button>
      ) : (
        <>
          <span className="text-sm text-danger">¿Restablecer? Se cerrará su sesión.</span>
          <button type="button" disabled={busy} onClick={run} className="text-danger font-medium px-2 py-2 cursor-pointer">{busy ? "…" : "Sí, restablecer"}</button>
          <button type="button" onClick={() => setArmed(false)} className="text-muted px-2 py-2 cursor-pointer">Cancelar</button>
        </>
      )}
      {error && <p className="text-sm text-danger w-full">{error}</p>}
    </div>
  );
}
