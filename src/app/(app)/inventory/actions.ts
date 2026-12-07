"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { requireAdmin, requireUser } from "@/lib/session";
import { partSchema, stockEntrySchema, type FormState } from "@/lib/validators";

async function codeTaken(code: string, exceptId?: string) {
  const p = await db.part.findUnique({ where: { code } });
  return !!p && p.id !== exceptId;
}

export async function createPart(_: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const p = partSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fieldErrors: p.error.flatten().fieldErrors };
  if (await codeTaken(p.data.code)) return { fieldErrors: { code: ["Ya existe una pieza con este código"] } };
  const part = await db.part.create({ data: p.data });
  revalidatePath("/inventory");
  redirect(`/inventory/${part.id}`);
}

export async function updatePart(id: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const p = partSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fieldErrors: p.error.flatten().fieldErrors };
  if (await codeTaken(p.data.code, id)) return { fieldErrors: { code: ["Ya existe una pieza con este código"] } };
  await db.part.update({ where: { id }, data: p.data });
  revalidatePath("/inventory");
  revalidatePath(`/inventory/${id}`);
  return { error: undefined };
}

export async function addStock(id: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const p = stockEntrySchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fieldErrors: p.error.flatten().fieldErrors };
  await db.part.update({ where: { id }, data: { stock: { increment: p.data.quantity } } });
  revalidatePath("/inventory");
  revalidatePath(`/inventory/${id}`);
}

export async function deletePart(id: string) {
  const me = await requireAdmin();
  const gone = await db.part.delete({ where: { id } }); // los conceptos de órdenes conservan su descripción
  await audit(me, "part.delete", `${gone.code} · ${gone.name}`);
  revalidatePath("/inventory");
  redirect("/inventory");
}
