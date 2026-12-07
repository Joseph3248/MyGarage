import { db } from "./db";

/**
 * Copia completa de los datos en JSON (para guardarla fuera de la nube).
 * No incluye contraseñas ni intentos de acceso: al restaurar, cada usuario define una nueva contraseña.
 * Las fotos viven aparte, en Supabase Storage.
 */
export async function buildExport() {
  const [users, customers, vehicles, orders, items, parts, photos, payments, reminders, appointments, services, audit] = await Promise.all([
    db.user.findMany({ select: { id: true, name: true, email: true, role: true, active: true, createdAt: true } }),
    db.customer.findMany(),
    db.vehicle.findMany(),
    db.workOrder.findMany(),
    db.workOrderItem.findMany(),
    db.part.findMany(),
    db.orderPhoto.findMany(),
    db.payment.findMany(),
    db.reminder.findMany(),
    db.appointment.findMany(),
    db.service.findMany(),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 5000 }),
  ]);
  return {
    app: "my-garage",
    exportedAt: new Date().toISOString(),
    counts: { customers: customers.length, vehicles: vehicles.length, orders: orders.length, payments: payments.length, parts: parts.length },
    users, customers, vehicles, orders, items, parts, photos, payments, reminders, appointments, services, audit,
  };
}
