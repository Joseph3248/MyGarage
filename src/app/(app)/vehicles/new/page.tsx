import { VehicleForm } from "@/components/VehicleForm";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { createVehicle } from "../../actions";

export default async function NewVehicle({ searchParams }: { searchParams: Promise<{ customerId?: string }> }) {
  await requireUser();
  const { customerId } = await searchParams;
  const customers = await db.customer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-semibold">Nuevo vehículo</h1>
      <VehicleForm action={createVehicle} customers={customers} defaultCustomerId={customerId} cancelHref="/vehicles" />
    </div>
  );
}
