import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { loadOrderPdf, parseDocType, pdfResponse } from "@/lib/orderPdf";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id || !(await db.user.findUnique({ where: { id: session.user.id } }))) {
    return new Response("No autorizado", { status: 401 });
  }
  const { id } = await params;
  const doc = await loadOrderPdf(id, parseDocType(new URL(req.url).searchParams.get("type")));
  if (!doc) return new Response("Orden no encontrada", { status: 404 });
  return pdfResponse(doc.bytes, doc.name);
}
