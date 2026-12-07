import { CustomerForm } from "@/components/CustomerForm";
import { requireUser } from "@/lib/session";
import { createCustomer } from "../../actions";

export default async function NewCustomer() {
  await requireUser();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-semibold">Nuevo cliente</h1>
      <CustomerForm action={createCustomer} cancelHref="/customers" />
    </div>
  );
}
