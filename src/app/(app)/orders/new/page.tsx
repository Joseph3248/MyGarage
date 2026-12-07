import { NewOrderForm } from "@/components/OrderForms";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { createOrder } from "../actions";

export default async function NewOrder({ searchParams }: { searchParams: Promise<{ vehicleId?: string }> }) {
  const user = await requireUser();
  const { vehicleId } = await searchParams;
  const [vehicles, mechanics] = await Promise.all([
    db.vehicle.findMany({ include: { customer: true }, orderBy: { plate: "asc" } }),
    db.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-semibold">Nueva orden</h1>
      <NewOrderForm
        action={createOrder}
        isAdmin={user.role === "ADMIN"}
        mechanics={mechanics}
        defaultVehicleId={vehicleId}
        vehicles={vehicles.map((v) => ({
          id: v.id, plate: v.plate, brand: v.brand, model: v.model, year: v.year,
          customerName: v.customer.name, customerId: v.customer.idNumber,
        }))}
      />
    </div>
  );
}
