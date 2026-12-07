import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { hhmm, ymd } from "@/lib/agenda";
import { AppointmentForm } from "@/components/AppointmentForm";
import { updateAppointment } from "../../actions";

export default async function EditAppointment({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const a = await db.appointment.findUnique({ where: { id } });
  if (!a) notFound();
  if (a.orderId) redirect(`/orders/${a.orderId}`); // ya es una orden
  const vehicles = await db.vehicle.findMany({ include: { customer: true }, orderBy: { plate: "asc" } });
  const services = await db.service.findMany({ where: { active: true }, select: { name: true }, orderBy: { name: "asc" } });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-semibold">Editar cita</h1>
      <AppointmentForm
        action={updateAppointment.bind(null, id)}
        suggestions={services.map((s) => s.name)}
        submitLabel="Guardar cambios"
        cancelHref={`/appointments?date=${ymd(a.startsAt)}`}
        defaults={{ vehicleId: a.vehicleId, date: ymd(a.startsAt), time: hhmm(a.startsAt), durationMin: a.durationMin, reason: a.reason, notes: a.notes ?? "" }}
        vehicles={vehicles.map((v) => ({
          id: v.id, plate: v.plate, brand: v.brand, model: v.model, year: v.year,
          customerName: v.customer.name, customerId: v.customer.idNumber,
        }))}
      />
    </div>
  );
}
