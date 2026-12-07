import type { Prisma } from "@prisma/client";
import { db } from "./db";

export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const MAX_PHOTOS_PER_ORDER = 30;
/** Las fotos de órdenes entregadas se borran pasados estos días. */
export const RETENTION_DAYS = Math.max(1, Number(process.env.PHOTO_RETENTION_DAYS) || 90);
/** Tope de espacio total para fotos; al llegar se rechazan las nuevas (el plan gratuito de Supabase da 1 GB). */
export const MAX_TOTAL_MB = Math.max(1, Number(process.env.PHOTOS_MAX_MB) || 900);
export const MAX_TOTAL_BYTES = MAX_TOTAL_MB * 1024 * 1024;

// Las fotos viven en un bucket PRIVADO de Supabase Storage. Solo el servidor (con la clave de servicio)
// puede leerlas o escribirlas; al navegador se las entrega la app, y solo con sesión iniciada.
const BUCKET = process.env.SUPABASE_BUCKET || "photos";

function cfg() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY para guardar fotos");
  return { base: `${url}/storage/v1`, headers: { Authorization: `Bearer ${key}`, apikey: key } };
}

/** Reconoce la imagen por su contenido (no por el nombre ni el tipo que declare el navegador). */
export function detectImage(b: Uint8Array): { mime: string; ext: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { mime: "image/png", ext: "png" };
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50)
    return { mime: "image/webp", ext: "webp" };
  return null;
}

// El nombre del objeto es siempre el id generado por la base de datos: nunca texto del usuario.
export async function savePhotoFile(id: string, data: Uint8Array, mime = "application/octet-stream") {
  const { base, headers } = cfg();
  const r = await fetch(`${base}/object/${BUCKET}/${id}`, {
    method: "POST",
    headers: { ...headers, "Content-Type": mime, "x-upsert": "true" },
    body: Buffer.from(data),
  });
  if (!r.ok) throw new Error(`Storage: ${r.status} ${await r.text().catch(() => "")}`);
}

export async function readPhotoFile(id: string): Promise<Buffer> {
  const { base, headers } = cfg();
  const r = await fetch(`${base}/object/${BUCKET}/${id}`, { headers, cache: "no-store" });
  if (!r.ok) throw new Error(`Storage: ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

export async function deletePhotoFiles(ids: string[]) {
  if (ids.length === 0) return;
  try {
    const { base, headers } = cfg();
    for (let i = 0; i < ids.length; i += 500) {
      await fetch(`${base}/object/${BUCKET}`, {
        method: "DELETE",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ prefixes: ids.slice(i, i + 500) }),
      });
    }
  } catch { /* si falla, la limpieza de huérfanos lo recoge después */ }
}

/** Ids de fotos de las órdenes que se van a borrar (para quitar sus archivos después). */
export async function photoIdsWhere(where: Prisma.OrderPhotoWhereInput) {
  return (await db.orderPhoto.findMany({ where, select: { id: true } })).map((p) => p.id);
}

export async function photoUsage() {
  const a = await db.orderPhoto.aggregate({ _count: true, _sum: { size: true } });
  return { count: a._count, bytes: a._sum.size ?? 0 };
}

/** Borra las fotos de órdenes entregadas hace más de RETENTION_DAYS. */
export async function purgeExpired(days = RETENTION_DAYS) {
  const cutoff = new Date(Date.now() - days * 86_400_000);
  const old = await db.orderPhoto.findMany({
    where: { order: { status: "DELIVERED", completedAt: { lt: cutoff } } },
    select: { id: true, size: true },
  });
  if (old.length === 0) return { removed: 0, bytes: 0 };
  const ids = old.map((p) => p.id);
  await db.orderPhoto.deleteMany({ where: { id: { in: ids } } });
  await deletePhotoFiles(ids);
  return { removed: old.length, bytes: old.reduce((s, p) => s + p.size, 0) };
}

type StoredObject = { name: string; created_at?: string; updated_at?: string };

/** Borra archivos del bucket que ya no tienen registro en la base de datos (restos de fallos). */
export async function purgeOrphanFiles() {
  let objs: StoredObject[] = [];
  try {
    const { base, headers } = cfg();
    for (let offset = 0; offset < 20_000; offset += 1000) {
      const r = await fetch(`${base}/object/list/${BUCKET}`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ prefix: "", limit: 1000, offset }),
      });
      if (!r.ok) break;
      const page = (await r.json()) as StoredObject[];
      objs = objs.concat(page);
      if (page.length < 1000) break;
    }
  } catch { return 0; }

  const known = new Set<string>();
  for (let i = 0; i < objs.length; i += 500) {
    const chunk = objs.slice(i, i + 500).map((o) => o.name);
    (await db.orderPhoto.findMany({ where: { id: { in: chunk } }, select: { id: true } })).forEach((p) => known.add(p.id));
  }
  // No toca archivos recién creados (una subida puede estar en curso)
  const stale = objs.filter((o) => {
    if (known.has(o.name)) return false;
    const t = Date.parse(o.created_at ?? o.updated_at ?? "");
    return Number.isFinite(t) && Date.now() - t > 10 * 60_000;
  }).map((o) => o.name);
  await deletePhotoFiles(stale);
  return stale.length;
}

let lastSweep = 0;
/** Limpieza automática: como mucho una vez cada 6 h, aprovechando que alguien sube una foto. */
export async function maybeSweep() {
  if (Date.now() - lastSweep < 6 * 3_600_000) return;
  lastSweep = Date.now();
  try { await purgeExpired(); await purgeOrphanFiles(); } catch { /* se reintenta en la próxima ronda */ }
}
