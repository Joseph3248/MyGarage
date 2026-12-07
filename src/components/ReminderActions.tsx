"use client";

import { useState } from "react";
import { ConfirmDelete } from "./ConfirmDelete";
import { completeReminder, deleteReminder, reminderWhatsapp } from "@/app/(app)/reminders/actions";

/** WhatsApp al cliente, marcar como hecho y eliminar (con doble confirmación). */
export function ReminderActions({ id, what, pending = true }: { id: string; what: string; pending?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function whatsapp() {
    setBusy(true); setNote("");
    try {
      const r = await reminderWhatsapp(id);
      if (!r.waUrl) { setNote(r.error ?? "No se pudo armar el mensaje"); return; }
      if (!r.hasPhone) setNote("Elige el contacto en WhatsApp. Para abrir directo el chat del cliente, configura WHATSAPP_COUNTRY_CODE.");
      if (!window.open(r.waUrl, "_blank", "noopener")) window.location.href = r.waUrl;
    } catch { setNote("No se pudo completar. Intenta de nuevo."); }
    finally { setBusy(false); }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1 flex-wrap justify-end">
        {pending && (
          <>
            <button type="button" disabled={busy} onClick={whatsapp} className="btn !bg-[#25d366] hover:!bg-[#20bd5a] !text-white !px-3 !py-1.5 !text-sm">
              {busy ? "…" : "WhatsApp"}
            </button>
            <form action={completeReminder.bind(null, id)}>
              <button className="btn btn-ghost !px-3 !py-1.5 !text-sm">Hecho</button>
            </form>
          </>
        )}
        <ConfirmDelete compact action={deleteReminder.bind(null, id)} what={what} />
      </div>
      {note && <p className="text-xs text-muted max-w-60 text-right">{note}</p>}
    </div>
  );
}
