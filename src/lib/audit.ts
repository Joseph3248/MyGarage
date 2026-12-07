import { db } from "./db";

type Actor = { id: string; name: string };

/** Anota una acción sensible: quién, qué y cuándo. Nunca debe romper la acción que la origina. */
export async function audit(actor: Actor | null, action: string, detail: string) {
  try {
    await db.auditLog.create({
      data: { userId: actor?.id ?? null, userName: actor?.name ?? "Sistema", action, detail: detail.slice(0, 300) },
    });
  } catch { /* la auditoría es de apoyo: si falla, la operación sigue */ }
}

export const ACTION_LABEL: Record<string, string> = {
  "customer.delete": "Cliente eliminado",
  "vehicle.delete": "Vehículo eliminado",
  "order.delete": "Orden eliminada",
  "payment.add": "Pago registrado",
  "payment.delete": "Pago eliminado",
  "part.delete": "Pieza eliminada",
  "service.delete": "Servicio eliminado",
  "service.price": "Precio de servicio cambiado",
  "user.role": "Rol cambiado",
  "user.approve": "Usuario aprobado",
  "user.deactivate": "Usuario desactivado",
  "user.reset": "Contraseña restablecida",
  "user.password": "Contraseña cambiada",
  "backup.export": "Copia de datos descargada",
  "backup.create": "Respaldo creado",
  "backup.auto": "Respaldo automático",
  "backup.delete": "Respaldo eliminado",
  "photos.purge": "Fotos liberadas",
  "login.locked": "Cuenta bloqueada por intentos",
};
