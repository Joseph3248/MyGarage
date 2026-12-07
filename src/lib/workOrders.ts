import { db } from "./db";

/** Crea una orden con el siguiente número libre (reintenta si dos se crean a la vez). */
export async function createWorkOrder(data: {
  vehicleId: string; complaint: string; mileage?: number | null; mechanicId?: string | null;
}) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const last = await db.workOrder.aggregate({ _max: { number: true } });
    try {
      return await db.workOrder.create({
        data: {
          number: (last._max.number ?? 0) + 1,
          vehicleId: data.vehicleId,
          complaint: data.complaint,
          mileage: data.mileage ?? null,
          mechanicId: data.mechanicId ?? null,
        },
      });
    } catch (e) {
      if (attempt === 4) throw e;
    }
  }
  throw new Error("No se pudo crear la orden");
}
