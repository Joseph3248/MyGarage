import { loadOrderPdf, parseDocType, pdfResponse } from "@/lib/orderPdf";
import { verifyShare } from "@/lib/share";

// Ruta pública: solo sirve el PDF si la firma del enlace es válida y no ha caducado.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const q = new URL(req.url).searchParams;
  const type = parseDocType(q.get("type"));
  if (!verifyShare(id, type, q.get("exp"), q.get("sig"))) {
    return new Response("Enlace no válido o vencido", { status: 403 });
  }
  const doc = await loadOrderPdf(id, type);
  if (!doc) return new Response("Documento no disponible", { status: 404 });
  return pdfResponse(doc.bytes, doc.name);
}
