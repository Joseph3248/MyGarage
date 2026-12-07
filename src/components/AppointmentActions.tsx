"use client";

import Link from "next/link";
import { useState } from "react";
import { ConfirmDelete } from "./ConfirmDelete";
import {
  appointmentWhatsapp, convertToOrder, deleteAppointment, setAppointmentStatus,
} from "@/app/(app)/appointments/actions";

/** Acciones de una cita: crear orden (1 clic), WhatsApp, editar, cancelar / no llegó, eliminar. */
export function AppointmentActions({ id, status, orderId, what }: { id: string; status: string; orderId: string | null; what: string }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function whatsapp() {
    setBusy(true); setNote("");
    try {
      const r = await appointmentWhatsapp(id);
      if (!r.waUrl) { setNote(r.error ?? "No se pudo armar el mensaje"); return; }
      if (!r.hasPhone) setNote("Elige el contacto en WhatsApp. Para abrir directo el chat del cliente, configura WHATSAPP_COUNTRY_CODE.");
      if (!window.open(r.waUrl, "_blank", "noopener")) window.location.href = r.waUrl;
    } catch { setNote("No se pudo completar. Intenta de nuevo."); }
    finally { setBusy(false); }
  }

  const small = "!px-3 !py-1.5 !text-sm";
  return (
    <div className="flex flex-col gap-2 sm:items-end">
      <div className="flex flex-wrap items-center gap-2">
        {status === "SCHEDULED" && (
          <>
            <form action={convertToOrder.bind(null, id)}>
              <button className={`btn ${small}`}>Crear orden</button>
            </form>
            <button type="button" disabled={busy} onClick={whatsapp}
              className={`btn !bg-[#25d366] hover:!bg-[#20bd5a] !text-white ${small}`}>{busy ? "…" : "WhatsApp"}</button>
            <Link href={`/appointments/${id}/edit`} className={`btn btn-ghost ${small}`}>Editar</Link>
          </>
        )}
        {status === "ARRIVED" && orderId && <Link href={`/orders/${orderId}`} className={`btn btn-ghost ${small}`}>Ver orden</Link>}
        {status === "CANCELLED" || status === "NO_SHOW" ? (
          <form action={setAppointmentStatus.bind(null, id, "SCHEDULED")}>
            <button className={`btn btn-ghost ${small}`}>Reabrir</button>
          </form>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {status === "SCHEDULED" && (
          <>
            <form action={setAppointmentStatus.bind(null, id, "NO_SHOW")}>
              <button className="text-sm text-muted px-2 py-2 cursor-pointer">No llegó</button>
            </form>
            <form action={setAppointmentStatus.bind(null, id, "CANCELLED")}>
              <button className="text-sm text-muted px-2 py-2 cursor-pointer">Cancelar</button>
            </form>
          </>
        )}
        {status !== "ARRIVED" && <ConfirmDelete compact action={deleteAppointment.bind(null, id)} what={what} />}
      </div>
      {note && <p className="text-xs text-muted max-w-60 sm:text-right">{note}</p>}
    </div>
  );
}
