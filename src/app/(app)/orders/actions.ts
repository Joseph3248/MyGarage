"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin, requireUser } from "@/lib/session";
import { itemSchema, orderSchema, paymentSchema, type FormState } from "@/lib/validators";
import { isStatus, money, orderTotal } from "@/lib/orders";
import { signedShareParams } from "@/lib/share";
import { balanceOf, round2 } from "@/lib/payments";
import { restoreStock } from "@/lib/stock";
import { audit } from "@/lib/audit";
import { createWorkOrder } from "@/lib/workOrders";
import { waPhone } from "@/lib/phone";
import { deletePhotoFiles, photoIdsWhere } from "@/lib/photos";

export async function createOrder(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const p = orderSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fieldErrors: p.error.flatten().fieldErrors };
  const { vehicleId, complaint, mileage, mechanicId } = p.data;
  if (!(await db.vehicle.findUnique({ where: { id: vehicleId } }))) {
    return { fieldErrors: { vehicleId: ["Vehículo no encontrado"] } };
  }
  // Un mecánico solo puede asignarse a sí mismo; el admin elige a cualquiera
  const assignee = user.role === "ADMIN" ? mechanicId || null : user.id;
  try {
    const o = await createWorkOrder({ vehicleId, complaint, mileage, mechanicId: assignee });
    revalidatePath("/orders");
    redirect(`/orders/${o.id}`);
  } catch (e) {
    if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
    return { error: "No se pudo crear la orden, intenta de nuevo" };
  }
}

export async function setStatus(id: string, status: string) {
  await requireUser();
  if (!isStatus(status)) return;
  await db.workOrder.update({
    where: { id },
    data: { status, completedAt: status === "READY" || status === "DELIVERED" ? new Date() : null },
  });
  revalidatePath(`/orders/${id}`);
  revalidatePath("/orders");
}

export async function saveOrderMeta(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const notes = String(fd.get("notes") ?? "").trim() || null;
  const data: { notes: string | null; mechanicId?: string | null } = { notes };
  if (user.role === "ADMIN") data.mechanicId = String(fd.get("mechanicId") ?? "") || null;
  await db.workOrder.update({ where: { id }, data });
  revalidatePath(`/orders/${id}`);
  return { error: undefined };
}

export async function addItem(orderId: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const p = itemSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fieldErrors: p.error.flatten().fieldErrors };
  const partId = String(fd.get("partId") ?? "") || null;
  if (partId) {
    // Descuenta stock de forma atómica: solo si alcanza
    const failed = await db.$transaction(async (tx) => {
      const r = await tx.part.updateMany({
        where: { id: partId, stock: { gte: p.data.quantity } },
        data: { stock: { decrement: p.data.quantity } },
      });
      if (r.count === 0) {
        const part = await tx.part.findUnique({ where: { id: partId } });
        return part ? `Stock insuficiente: quedan ${part.stock} de ${part.name}` : "La pieza ya no existe";
      }
      await tx.workOrderItem.create({ data: { orderId, partId, ...p.data } });
      return null;
    });
    if (failed) return { fieldErrors: { quantity: [failed] } };
  } else {
    await db.workOrderItem.create({ data: { orderId, ...p.data } });
  }
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/inventory");
}

export async function removeItem(orderId: string, itemId: string) {
  await requireUser();
  await db.$transaction(async (tx) => {
    await restoreStock(tx, { id: itemId, orderId });
    await tx.workOrderItem.deleteMany({ where: { id: itemId, orderId } });
  });
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/inventory");
}

export async function deleteOrder(id: string) {
  const me = await requireAdmin();
  if ((await db.payment.count({ where: { orderId: id } })) > 0) return; // el dinero cobrado no se borra con la orden
  const photoIds = await photoIdsWhere({ orderId: id });
  await db.$transaction(async (tx) => {
    await restoreStock(tx, { orderId: id });
    const gone = await tx.workOrder.delete({ where: { id } });
    await tx.auditLog.create({ data: { userId: me.id, userName: me.name, action: "order.delete", detail: `Orden #${gone.number}: ${gone.complaint}`.slice(0, 300) } });
  });
  await deletePhotoFiles(photoIds);
  revalidatePath("/orders");
  revalidatePath("/inventory");
  redirect("/orders");
}

export type WhatsappLink = { waUrl?: string; local?: boolean; hasPhone?: boolean; error?: string };

/** Arma el mensaje de WhatsApp para el cliente con un enlace firmado al PDF. */
export async function whatsappLink(orderId: string, type: string): Promise<WhatsappLink> {
  await requireUser();
  const o = await db.workOrder.findUnique({
    where: { id: orderId },
    include: { vehicle: { include: { customer: true } }, items: true },
  });
  if (!o) return { error: "Orden no encontrada" };
  const docType = type === "comprobante" ? "comprobante" : "cotizacion";

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost";
  const proto = h.get("x-forwarded-proto") ?? (/^(localhost|127\.|\[::1\])/.test(host) ? "http" : "https");
  const base = (process.env.APP_URL ?? `${proto}://${host}`).replace(/\/$/, "");
  // Direcciones que el cliente no puede abrir desde su teléfono
  const local = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(base.replace(/^https?:\/\//, ""));

  const { exp, sig } = signedShareParams(o.id, docType);
  const link = `${base}/share/${o.id}?type=${docType}&exp=${exp}&sig=${sig}`;

  const c = o.vehicle.customer;
  const v = o.vehicle;
  const label = docType === "cotizacion" ? "cotización" : "comprobante de servicio";
  const text =
    `Hola ${c.name.split(" ")[0]}, te comparto la ${label} N.º ${String(o.number).padStart(4, "0")} ` +
    `de tu ${v.brand} ${v.model} (${v.plate}) por ${money(orderTotal(o.items))}:\n${link}`;

  const phone = waPhone(c.phone);
  const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  return { waUrl, local, hasPhone: !!phone };
}

export async function deletePhoto(orderId: string, photoId: string) {
  await requireUser();
  const p = await db.orderPhoto.findFirst({ where: { id: photoId, orderId }, select: { id: true } });
  if (!p) return;
  await db.orderPhoto.delete({ where: { id: p.id } });
  await deletePhotoFiles([p.id]);
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/users");
}

export async function addPayment(orderId: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const p = paymentSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fieldErrors: p.error.flatten().fieldErrors };
  const amount = round2(p.data.amount);

  const problem = await db.$transaction(async (tx) => {
    const o = await tx.workOrder.findUnique({ where: { id: orderId }, include: { items: true, payments: true } });
    if (!o) return "Orden no encontrada";
    const total = orderTotal(o.items);
    if (total <= 0) return "Agrega conceptos a la orden antes de cobrar";
    const balance = balanceOf(total, o.payments);
    if (balance <= 0.004) return "Esta orden ya está pagada";
    if (amount > balance + 0.004) return `El pago excede el saldo pendiente (${money(balance)})`;
    await tx.payment.create({
      data: { orderId, amount, method: p.data.method, note: p.data.note || null, createdById: user.id },
    });
    await tx.auditLog.create({ data: { userId: user.id, userName: user.name, action: "payment.add", detail: `${money(amount)} (${p.data.method}) en orden #${o.number}` } });
    return null;
  });
  if (problem) return { fieldErrors: { amount: [problem] } };
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/cash");
}

export async function deletePayment(orderId: string, paymentId: string) {
  const me = await requireAdmin();
  const pay = await db.payment.findFirst({ where: { id: paymentId, orderId }, include: { order: { select: { number: true } } } });
  if (!pay) return;
  await db.payment.delete({ where: { id: pay.id } });
  await audit(me, "payment.delete", `${money(pay.amount)} (${pay.method}) de la orden #${pay.order.number}`);
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/cash");
}
