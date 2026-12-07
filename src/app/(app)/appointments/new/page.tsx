import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { DATE_RE, todayCR } from "@/lib/agenda";
import { AppointmentForm } from "@/components/AppointmentForm";
import { createAppointment } from "../actions";

export default async function NewAppointment({
  searchParams,
}: { searchParams: Promise<{ vehicleId?: string; date?: string; reason?: string }> }) {
  await requireUser();
  const { vehicleId, date, reason } = await searchParams;
  const vehicles = await db.vehicle.findMany({ include: { customer: true }, orderBy: { plate: "asc" } });
  const services = await db.service.findMany({ where: { active: true }, select: { name: true }, orderBy: { name: "asc" } });
  const day = date && DATE_RE.test(date) ? date : todayCR();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-semibold">Nueva cita</h1>
      <AppointmentForm
        action={createAppointment}
        suggestions={services.map((s) => s.name)}
        submitLabel="Agendar cita"
        cancelHref={`/appointments?date=${day}`}
        defaults={{ vehicleId, date: day, time: "08:00", durationMin: 60, reason: reason?.slice(0, 200) ?? "", notes: "" }}
        vehicles={vehicles.map((v) => ({
          id: v.id, plate: v.plate, brand: v.brand, model: v.model, year: v.year,
          customerName: v.customer.name, customerId: v.customer.idNumber,
        }))}
      />
    </div>
  );
}
