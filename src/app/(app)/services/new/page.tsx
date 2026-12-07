import { ServiceForm } from "@/components/ServiceForm";
import { requireAdmin } from "@/lib/session";
import { createService } from "../actions";

export default async function NewService() {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-semibold">Nuevo servicio</h1>
      <ServiceForm action={createService} />
    </div>
  );
}
