import type { Prisma } from "@prisma/client";

/** Devuelve al inventario las piezas de los conceptos que coinciden (antes de borrarlos). */
export async function restoreStock(tx: Prisma.TransactionClient, where: Prisma.WorkOrderItemWhereInput) {
  const items = await tx.workOrderItem.findMany({ where: { ...where, partId: { not: null } } });
  for (const i of items) {
    await tx.part.update({ where: { id: i.partId! }, data: { stock: { increment: i.quantity } } });
  }
}
