"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin, requireUser } from "@/lib/session";
import { audit } from "@/lib/audit";
import { restoreStock } from "@/lib/stock";
import { deletePhotoFiles, photoIdsWhere, purgeExpired, purgeOrphanFiles } from "@/lib/photos";
import { customerSchema, vehicleSchema, type FormState } from "@/lib/validators";

const clean = (v?: string) => (v ? v : null);

async function idTaken(idNumber: string, exceptId?: string) {
  const c = await db.customer.findUnique({ where: { idNumber } });
  return !!c && c.id !== exceptId;
}

export async function createCustomer(_: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const p = customerSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fieldErrors: p.error.flatten().fieldErrors };
  if (await idTaken(p.data.idNumber, undefined)) return { fieldErrors: { idNumber: ["Ya existe un cliente con esta cédula"] } };
  const c = await db.customer.create({
    data: { ...p.data, email: clean(p.data.email), notes: clean(p.data.notes) },
  });
  revalidatePath("/customers");
  redirect(`/customers/${c.id}`);
}

export async function updateCustomer(id: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const p = customerSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fieldErrors: p.error.flatten().fieldErrors };
  if (await idTaken(p.data.idNumber, id)) return { fieldErrors: { idNumber: ["Ya existe un cliente con esta cédula"] } };
  await db.customer.update({
    where: { id },
    data: { ...p.data, email: clean(p.data.email), notes: clean(p.data.notes) },
  });
  revalidatePath("/customers");
  redirect(`/customers/${id}`);
}

export async function deleteCustomer(id: string) {
  const me = await requireAdmin();
  if ((await db.payment.count({ where: { order: { vehicle: { customerId: id } } } })) > 0) return; // tiene pagos registrados
  const photoIds = await photoIdsWhere({ order: { vehicle: { customerId: id } } });
  await db.$transaction(async (tx) => {
    await restoreStock(tx, { order: { vehicle: { customerId: id } } });
    const gone = await tx.customer.delete({ where: { id } });
    await tx.auditLog.create({ data: { userId: me.id, userName: me.name, action: "customer.delete", detail: `${gone.name} (${gone.idNumber ?? "sin cédula"})` } });
  });
  await deletePhotoFiles(photoIds);
  revalidatePath("/customers");
  redirect("/customers");
}

async function plateTaken(plate: string, exceptId?: string) {
  const v = await db.vehicle.findUnique({ where: { plate } });
  return !!v && v.id !== exceptId;
}

export async function createVehicle(_: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const p = vehicleSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fieldErrors: p.error.flatten().fieldErrors };
  if (await plateTaken(p.data.plate)) return { fieldErrors: { plate: ["Esta placa ya está registrada"] } };
  await db.vehicle.create({ data: { ...p.data, color: clean(p.data.color), notes: clean(p.data.notes) } });
  revalidatePath("/vehicles");
  redirect(`/customers/${p.data.customerId}`);
}

export async function updateVehicle(id: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const p = vehicleSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fieldErrors: p.error.flatten().fieldErrors };
  if (await plateTaken(p.data.plate, id)) return { fieldErrors: { plate: ["Esta placa ya está registrada"] } };
  await db.vehicle.update({
    where: { id },
    data: { ...p.data, color: clean(p.data.color), notes: clean(p.data.notes) },
  });
  revalidatePath("/vehicles");
  redirect(`/customers/${p.data.customerId}`);
}

export async function deleteVehicle(id: string) {
  const me = await requireAdmin();
  if ((await db.payment.count({ where: { order: { vehicleId: id } } })) > 0) return; // tiene pagos registrados
  const photoIds = await photoIdsWhere({ order: { vehicleId: id } });
  const v = await db.$transaction(async (tx) => {
    await restoreStock(tx, { order: { vehicleId: id } });
    const gone = await tx.vehicle.delete({ where: { id } });
    await tx.auditLog.create({ data: { userId: me.id, userName: me.name, action: "vehicle.delete", detail: `${gone.brand} ${gone.model} ${gone.plate}` } });
    return gone;
  });
  await deletePhotoFiles(photoIds);
  revalidatePath("/vehicles");
  redirect(`/customers/${v.customerId}`);
}

export async function setUserRole(id: string, role: "ADMIN" | "MECHANIC") {
  const me = await requireAdmin();
  if (me.id === id) return; // no puedes cambiar tu propio rol
  const target = await db.user.update({ where: { id }, data: { role } });
  await audit(me, "user.role", `${target.name} ahora es ${role === "ADMIN" ? "administrador" : "mecánico"}`);
  revalidatePath("/users");
}

/** Libera espacio: fotos de órdenes entregadas hace mucho + archivos sueltos. */
export async function purgePhotosNow() {
  const me = await requireAdmin();
  await purgeExpired();
  await purgeOrphanFiles();
  await audit(me, "photos.purge", "Liberó espacio de fotos antiguas");
  revalidatePath("/users");
}
