"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { reminderSchema, type FormState } from "@/lib/validators";
import { addMonths, currentKm, dueText } from "@/lib/reminders";
import { waPhone } from "@/lib/phone";

function refresh(orderId?: string | null, vehicleId?: string) {
  revalidatePath("/reminders");
  revalidatePath("/");
  if (orderId) revalidatePath(`/orders/${orderId}`);
  if (vehicleId) revalidatePath(`/vehicles/${vehicleId}`);
}

/** Programa el próximo servicio de la orden: en X meses, a los X km más, o ambos. */
export async function addReminder(orderId: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const p = reminderSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fieldErrors: p.error.flatten().fieldErrors };
  const { title, months, km } = p.data;
  if (months == null && km == null) {
    return { fieldErrors: { months: ["Indica en cuántos meses, en cuántos km, o ambos"] } };
  }
  const o = await db.workOrder.findUnique({
    where: { id: orderId },
    select: { id: true, mileage: true, vehicleId: true, vehicle: { select: { orders: { select: { mileage: true } } } } },
  });
  if (!o) return { error: "Orden no encontrada" };

  // Los km se cuentan desde el kilometraje de esta orden (o el último conocido del vehículo)
  let dueMileage: number | null = null;
  if (km != null) {
    const base = o.mileage ?? currentKm(o.vehicle.orders);
    if (base == null) {
      return { fieldErrors: { km: ["Este vehículo no tiene kilometraje registrado; usa solo meses"] } };
    }
    dueMileage = base + km;
  }
  await db.reminder.create({
    data: {
      vehicleId: o.vehicleId,
      orderId: o.id,
      title,
      dueDate: months != null ? addMonths(new Date(), months) : null,
      dueMileage,
    },
  });
  refresh(orderId, o.vehicleId);
}

export async function completeReminder(id: string) {
  await requireUser();
  const r = await db.reminder.findUnique({ where: { id }, select: { orderId: true, vehicleId: true, doneAt: true } });
  if (!r || r.doneAt) return;
  await db.reminder.update({ where: { id }, data: { doneAt: new Date() } });
  refresh(r.orderId, r.vehicleId);
}

export async function deleteReminder(id: string) {
  await requireUser();
  const r = await db.reminder.findUnique({ where: { id }, select: { orderId: true, vehicleId: true } });
  if (!r) return;
  await db.reminder.delete({ where: { id } });
  refresh(r.orderId, r.vehicleId);
}

export type ReminderWa = { waUrl?: string; hasPhone?: boolean; error?: string };

/** Mensaje de WhatsApp para avisarle al cliente que le toca su servicio. */
export async function reminderWhatsapp(id: string): Promise<ReminderWa> {
  await requireUser();
  const r = await db.reminder.findUnique({
    where: { id },
    include: { vehicle: { include: { customer: true, orders: { select: { mileage: true } } } } },
  });
  if (!r) return { error: "Recordatorio no encontrado" };
  const { vehicle: v } = r;
  const shop = process.env.TALLER_NOMBRE || "My Garage";
  const when = dueText(r, currentKm(v.orders));
  const text =
    `Hola ${v.customer.name.split(" ")[0]}, te escribimos de ${shop}. ` +
    `A tu ${v.brand} ${v.model} (${v.plate}) le toca: ${r.title} — ${when}. ` +
    `¿Quieres que te agendemos una cita?`;
  const phone = waPhone(v.customer.phone);
  return { waUrl: `https://wa.me/${phone}?text=${encodeURIComponent(text)}`, hasPhone: !!phone };
}
