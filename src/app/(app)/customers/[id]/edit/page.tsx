import { notFound } from "next/navigation";
import { CustomerForm } from "@/components/CustomerForm";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { updateCustomer } from "../../../actions";

export default async function EditCustomer({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const c = await db.customer.findUnique({ where: { id } });
  if (!c) notFound();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-semibold">Editar cliente</h1>
      <CustomerForm action={updateCustomer.bind(null, id)} customer={c} cancelHref={`/customers/${id}`} />
    </div>
  );
}
