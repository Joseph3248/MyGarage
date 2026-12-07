import Link from "next/link";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { notFound } from "next/navigation";
import { VehicleForm } from "@/components/VehicleForm";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { deleteVehicle, updateVehicle } from "../../../actions";

export default async function EditVehicle({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const v = await db.vehicle.findUnique({ where: { id } });
  if (!v) notFound();
  const customers = await db.customer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  const hasPayments = (await db.payment.count({ where: { order: { vehicleId: id } } })) > 0;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between max-w-xl">
        <h1 className="text-2xl sm:text-3xl font-semibold">Editar vehículo</h1>
        <div className="flex gap-2">
        <Link href={`/orders/new?vehicleId=${id}`} className="btn btn-ghost">Nueva orden</Link>
        {user.role === "ADMIN" && !hasPayments && (
          <ConfirmDelete action={deleteVehicle.bind(null, id)} what={`el vehículo ${v.plate}`} />
        )}
        </div>
      </div>
      {user.role === "ADMIN" && hasPayments && (
        <p className="text-sm text-muted max-w-xl">Este vehículo tiene órdenes con pagos registrados, por eso no se puede eliminar.</p>
      )}
      <VehicleForm action={updateVehicle.bind(null, id)} vehicle={v} customers={customers} cancelHref={`/customers/${v.customerId}`} />
    </div>
  );
}
