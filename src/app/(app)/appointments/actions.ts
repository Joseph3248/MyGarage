"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { appointmentSchema, type FormState } from "@/lib/validators";
import { endTime, fmtLongDay, fmtTime, parseSlot, ymd } from "@/lib/agenda";
import { createWorkOrder } from "@/lib/workOrders";
import { waPhone } from "@/lib/phone";

function refresh(...dates: Date[]) {
  revalidatePath("/appointments");
  revalidatePath("/");
  for (const d of dates) revalidatePath(`/appointments?date=${ymd(d)}`);
}

/** Valida y revisa que el mismo vehículo no tenga ya otra cita a esa hora. */
type Parsed =
  | { fail: FormState; data?: undefined }
  | { data: { vehicleId: string; startsAt: Date; durationMin: number; reason: string; notes: string | null }; fail?: undefined };

async function parse(fd: FormData, exceptId?: string): Promise<Parsed> {
  const p = appointmentSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fail: { fieldErrors: p.error.flatten().fieldErrors } as FormState };
  const d = p.data;
  const startsAt = parseSlot(d.date, d.time);
  if (Number.isNaN(startsAt.getTime())) return { fail: { fieldErrors: { date: ["Fecha no válida"] } } as FormState };
  if (!(await db.vehicle.findUnique({ where: { id: d.vehicleId }, select: { id: true } }))) {
    return { fail: { fieldErrors: { vehicleId: ["Vehículo no encontrado"] } } as FormState };
  }
  const endsAt = endTime(startsAt, d.durationMin);
  const sameDay = await db.appointment.findMany({
    where: {
      vehicleId: d.vehicleId, status: { in: ["SCHEDULED", "ARRIVED"] }, id: exceptId ? { not: exceptId } : undefined,
      startsAt: { gte: new Date(startsAt.getTime() - 24 * 3_600_000), lt: endsAt },
    },
  });
  if (sameDay.some((a) => endTime(a.startsAt, a.durationMin) > startsAt)) {
    return { fail: { fieldErrors: { time: ["Este vehículo ya tiene una cita a esa hora"] } } as FormState };
  }
  return { data: { vehicleId: d.vehicleId, startsAt, durationMin: d.durationMin, reason: d.reason, notes: d.notes || null } };
}

export async function createAppointment(_: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const r = await parse(fd);
  if (!r.data) return r.fail;
  await db.appointment.create({ data: r.data });
  refresh(r.data.startsAt);
  redirect(`/appointments?date=${ymd(r.data.startsAt)}`);
}

export async function updateAppointment(id: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const cur = await db.appointment.findUnique({ where: { id } });
  if (!cur) return { error: "Cita no encontrada" };
  if (cur.status === "ARRIVED") return { error: "Esta cita ya se convirtió en orden" };
  const r = await parse(fd, id);
  if (!r.data) return r.fail;
  await db.appointment.update({ where: { id }, data: r.data });
  refresh(cur.startsAt, r.data.startsAt);
  redirect(`/appointments?date=${ymd(r.data.startsAt)}`);
}

/** Un clic: el cliente llegó → se crea la orden con el motivo de la cita y se abre. */
export async function convertToOrder(id: string) {
  const me = await requireUser();
  // Reserva la cita antes de crear la orden para que un doble clic no genere dos órdenes
  const claimed = await db.appointment.updateMany({ where: { id, status: "SCHEDULED", orderId: null }, data: { status: "ARRIVED" } });
  if (claimed.count === 0) {
    const a = await db.appointment.findUnique({ where: { id }, select: { orderId: true } });
    redirect(a?.orderId ? `/orders/${a.orderId}` : "/appointments");
  }
  const a = await db.appointment.findUniqueOrThrow({ where: { id } });
  let orderId: string;
  try {
    const o = await createWorkOrder({
      vehicleId: a.vehicleId,
      complaint: a.notes ? `${a.reason}. ${a.notes}` : a.reason,
      mechanicId: me.role === "MECHANIC" ? me.id : null,
    });
    orderId = o.id;
    await db.appointment.update({ where: { id }, data: { orderId } });
  } catch {
    await db.appointment.update({ where: { id }, data: { status: "SCHEDULED" } });
    redirect("/appointments");
  }
  refresh(a.startsAt);
  revalidatePath("/orders");
  redirect(`/orders/${orderId}`);
}

export async function setAppointmentStatus(id: string, status: "SCHEDULED" | "CANCELLED" | "NO_SHOW") {
  await requireUser();
  const a = await db.appointment.findUnique({ where: { id } });
  if (!a || a.status === "ARRIVED") return; // con orden: ya no se cancela desde aquí
  await db.appointment.update({ where: { id }, data: { status } });
  refresh(a.startsAt);
}

export async function deleteAppointment(id: string) {
  await requireUser();
  const a = await db.appointment.findUnique({ where: { id } });
  if (!a) return;
  await db.appointment.delete({ where: { id } });
  refresh(a.startsAt);
}

export type ApptWa = { waUrl?: string; hasPhone?: boolean; error?: string };

/** Mensaje para confirmar la cita con el cliente por WhatsApp. */
export async function appointmentWhatsapp(id: string): Promise<ApptWa> {
  await requireUser();
  const a = await db.appointment.findUnique({ where: { id }, include: { vehicle: { include: { customer: true } } } });
  if (!a) return { error: "Cita no encontrada" };
  const { vehicle: v } = a;
  const shop = process.env.TALLER_NOMBRE || "My Garage";
  const text =
    `Hola ${v.customer.name.split(" ")[0]}, te confirmamos tu cita en ${shop} el ${fmtLongDay(ymd(a.startsAt)).replace(",", "")} ` +
    `a las ${fmtTime(a.startsAt)} para tu ${v.brand} ${v.model} (${v.plate}): ${a.reason}. ¿Nos confirmas que podrás venir?`;
  const phone = waPhone(v.customer.phone);
  return { waUrl: `https://wa.me/${phone}?text=${encodeURIComponent(text)}`, hasPhone: !!phone };
}
