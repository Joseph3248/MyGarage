import { PartForm } from "@/components/PartForm";
import { requireUser } from "@/lib/session";
import { createPart } from "../actions";

export default async function NewPart() {
  await requireUser();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-semibold">Nueva pieza</h1>
      <PartForm action={createPart} cancelHref="/inventory" />
    </div>
  );
}
