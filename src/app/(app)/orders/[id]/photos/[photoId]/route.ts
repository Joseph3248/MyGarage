import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { readPhotoFile } from "@/lib/photos";

export async function GET(_: Request, { params }: { params: Promise<{ id: string; photoId: string }> }) {
  const session = await auth();
  if (!session?.user?.id || !(await db.user.findUnique({ where: { id: session.user.id } }))) {
    return new Response("No autorizado", { status: 401 });
  }
  const { id, photoId } = await params;
  const photo = await db.orderPhoto.findFirst({ where: { id: photoId, orderId: id } });
  if (!photo) return new Response("No encontrada", { status: 404 });
  try {
    const data = await readPhotoFile(photo.id);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": photo.mime,
        "Content-Length": String(data.length),
        "Cache-Control": "private, max-age=86400, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Archivo no disponible", { status: 404 });
  }
}
