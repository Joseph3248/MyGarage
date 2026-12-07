"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

function Confirm({ compact }: { compact?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className={compact ? "text-danger font-medium px-2 py-2 cursor-pointer" : "btn btn-danger !bg-danger !text-white"}>
      {pending ? "Eliminando…" : "Sí, eliminar"}
    </button>
  );
}

/** Eliminar en dos pasos: el primer toque arma, el segundo confirma. */
export function ConfirmDelete({
  action, label = "Eliminar", what, compact,
}: { action: () => Promise<void>; label?: string; what: string; compact?: boolean }) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000); // se desarma solo
    return () => clearTimeout(t);
  }, [armed]);

  if (!armed) {
    return compact ? (
      <button type="button" aria-label={`Quitar ${what}`} onClick={() => setArmed(true)}
        className="text-danger text-xl leading-none px-2 py-1 cursor-pointer">×</button>
    ) : (
      <button type="button" onClick={() => setArmed(true)} className="btn btn-danger">{label}</button>
    );
  }

  return (
    <form action={action} className={`flex items-center gap-2 ${compact ? "" : "flex-wrap"}`} role="alertdialog" aria-label={`Confirmar eliminar ${what}`}>
      <span className="text-sm text-danger">{compact ? "¿Quitar?" : `¿Eliminar ${what}? No se puede deshacer.`}</span>
      <Confirm compact={compact} />
      <button type="button" onClick={() => setArmed(false)}
        className={compact ? "text-muted px-2 py-2 cursor-pointer" : "btn btn-ghost"}>
        Cancelar
      </button>
    </form>
  );
}
