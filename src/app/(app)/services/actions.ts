"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { money } from "@/lib/orders";
import { requireAdmin } from "@/lib/session";
import { serviceSchema, type FormState } from "@/lib/validators";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// SQLite distingue mayúsculas en el índice único: se compara aquí sin mayúsculas ni tildes
async function nameTaken(name: string, exceptId?: string) {
  const all = await db.service.findMany({ select: { id: true, name: true } });
  return all.some((s) => s.id !== exceptId && norm(s.name) === norm(name));
}

export async function createService(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = serviceSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fieldErrors: p.error.flatten().fieldErrors };
  if (await nameTaken(p.data.name)) return { fieldErrors: { name: ["Ya existe un servicio con este nombre"] } };
  await db.service.create({ data: p.data });
  revalidatePath("/services");
  redirect("/services");
}

export async function updateService(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const p = serviceSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fieldErrors: p.error.flatten().fieldErrors };
  if (await nameTaken(p.data.name, id)) return { fieldErrors: { name: ["Ya existe un servicio con este nombre"] } };
  const before = await db.service.findUnique({ where: { id } });
  if (!before) return { error: "Servicio no encontrado" };
  await db.service.update({ where: { id }, data: p.data });
  if (before.price !== p.data.price) {
    await audit(me, "service.price", `${p.data.name}: ${money(before.price)} → ${money(p.data.price)}`);
  }
  revalidatePath("/services");
  redirect("/services");
}

/** Ocultar un servicio lo quita de los selectores sin perder el historial. */
export async function setServiceActive(id: string, active: boolean) {
  await requireAdmin();
  await db.service.update({ where: { id }, data: { active } });
  revalidatePath("/services");
  revalidatePath(`/services/${id}`);
}

export async function deleteService(id: string) {
  const me = await requireAdmin();
  const gone = await db.service.delete({ where: { id } }); // las órdenes ya hechas conservan su descripción y precio
  await audit(me, "service.delete", `${gone.name} (${money(gone.price)})`);
  revalidatePath("/services");
  redirect("/services");
}
