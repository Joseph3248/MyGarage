"use client";

import { useState } from "react";
import { whatsappLink } from "@/app/(app)/orders/actions";

const DOCS = [
  { type: "cotizacion", label: "Cotización" },
  { type: "comprobante", label: "Comprobante" },
] as const;

const isPhone = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

/**
 * PDF: descarga el archivo.
 * WhatsApp: en el teléfono adjunta el PDF al compartir; en la computadora abre
 * WhatsApp (chat del cliente) con el mensaje y un enlace firmado al PDF.
 */
export function PdfButtons({ orderId, number }: { orderId: string; number: number }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  async function getFile(type: string) {
    const res = await fetch(`/orders/${orderId}/pdf?type=${type}`);
    if (!res.ok) throw new Error("pdf");
    const blob = await res.blob();
    return new File([blob], `${type}-${String(number).padStart(4, "0")}.pdf`, { type: "application/pdf" });
  }

  async function run(key: string, job: () => Promise<void>) {
    setBusy(key); setError(""); setNote("");
    try { await job(); } catch { setError("No se pudo completar. Intenta de nuevo."); }
    finally { setBusy(null); }
  }

  const download = (type: string) => run(`pdf-${type}`, async () => {
    const file = await getFile(type);
    const url = URL.createObjectURL(file);
    const a = Object.assign(document.createElement("a"), { href: url, download: file.name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  });

  const whatsapp = (type: string) => run(`wa-${type}`, async () => {
    // Teléfono con HTTPS: el menú de compartir adjunta el PDF (se elige WhatsApp)
    if (isPhone() && "canShare" in navigator) {
      const file = await getFile(type);
      if (navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: file.name }); return; }
        catch (e) { if ((e as Error).name === "AbortError") return; /* si falla, seguimos con el enlace */ }
      }
    }
    const r = await whatsappLink(orderId, type);
    if (!r.waUrl) throw new Error(r.error);
    if (r.local) setNote("Este enlace solo se abre dentro de tu red. Para que el cliente lo abra, la app debe estar publicada en internet.");
    else if (!r.hasPhone) setNote("Elige el contacto en WhatsApp. Para abrir directo el chat del cliente, configura WHATSAPP_COUNTRY_CODE.");
    if (!window.open(r.waUrl, "_blank", "noopener")) window.location.href = r.waUrl;
  });

  return (
    <div className="space-y-3">
      {DOCS.map((d) => (
        <div key={d.type} className="card p-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <span className="font-medium pl-2">{d.label}</span>
          <div className="flex gap-2 max-[380px]:w-full">
            <button type="button" className="btn btn-ghost max-[380px]:flex-1" disabled={busy !== null} onClick={() => download(d.type)}>
              {busy === `pdf-${d.type}` ? "…" : "PDF"}
            </button>
            <button type="button" disabled={busy !== null} onClick={() => whatsapp(d.type)}
              className="btn !bg-[#25d366] hover:!bg-[#20bd5a] !text-white max-[380px]:flex-1">
              {busy === `wa-${d.type}` ? "…" : "WhatsApp"}
            </button>
          </div>
        </div>
      ))}
      {note && <p className="text-sm text-muted">{note}</p>}
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
