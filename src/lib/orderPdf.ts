import { db } from "./db";
import { paidTotal } from "./payments";
import { buildOrderPdf, type DocType } from "./pdf";

export const parseDocType = (t: string | null): DocType => (t === "comprobante" ? "comprobante" : "cotizacion");

export async function loadOrderPdf(id: string, type: DocType) {
  const o = await db.workOrder.findUnique({
    where: { id },
    include: { vehicle: { include: { customer: true } }, mechanic: true, items: { orderBy: { id: "asc" } }, payments: true },
  });
  if (!o) return null;
  const bytes = await buildOrderPdf(
    {
      number: o.number, status: o.status, complaint: o.complaint, mileage: o.mileage, notes: o.notes,
      createdAt: o.createdAt, vehicle: o.vehicle, customer: o.vehicle.customer,
      mechanic: o.mechanic?.name ?? null, items: o.items, paid: paidTotal(o.payments),
    },
    type,
  );
  const name = `${type}-${String(o.number).padStart(4, "0")}.pdf`;
  return { bytes, name };
}

export function pdfResponse(bytes: Uint8Array, name: string) {
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
