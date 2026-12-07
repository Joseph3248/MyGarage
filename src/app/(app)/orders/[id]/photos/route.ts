import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import {
  MAX_PHOTOS_PER_ORDER, MAX_PHOTO_BYTES, MAX_TOTAL_BYTES, deletePhotoFiles, detectImage, maybeSweep, photoUsage, savePhotoFile,
} from "@/lib/photos";

const json = (body: object, status = 200) => Response.json(body, { status });

// Sube UNA foto por petición (el navegador las reduce antes de enviarlas).
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id || !(await db.user.findUnique({ where: { id: session.user.id } }))) {
    return json({ error: "No autorizado" }, 401);
  }
  const { id } = await params;
  if (!(await db.workOrder.findUnique({ where: { id }, select: { id: true } }))) {
    return json({ error: "Orden no encontrada" }, 404);
  }
  if ((await db.orderPhoto.count({ where: { orderId: id } })) >= MAX_PHOTOS_PER_ORDER) {
    return json({ error: `Máximo ${MAX_PHOTOS_PER_ORDER} fotos por orden` }, 400);
  }

  void maybeSweep(); // libera fotos vencidas de vez en cuando
  const usage = await photoUsage();

  let form: FormData;
  try { form = await req.formData(); } catch { return json({ error: "Envío no válido" }, 400); }
  const f = form.get("file");
  if (!(f instanceof File)) return json({ error: "Falta la foto" }, 400);
  if (f.size === 0 || f.size > MAX_PHOTO_BYTES) return json({ error: "La foto pesa demasiado (máx. 8 MB)" }, 413);

  if (usage.bytes + f.size > MAX_TOTAL_BYTES) {
    return json({ error: "El almacenamiento de fotos está lleno. Pide al administrador que libere espacio." }, 507);
  }

  const bytes = new Uint8Array(await f.arrayBuffer());
  const kind = detectImage(bytes);
  if (!kind) return json({ error: "Formato no admitido (usa JPG, PNG o WebP)" }, 415);

  const photo = await db.orderPhoto.create({ data: { orderId: id, mime: kind.mime, size: bytes.length } });
  try { await savePhotoFile(photo.id, bytes, kind.mime); }
  catch {
    await db.orderPhoto.delete({ where: { id: photo.id } }).catch(() => {});
    await deletePhotoFiles([photo.id]);
    return json({ error: "No se pudo guardar la foto" }, 500);
  }
  return json({ id: photo.id });
}
