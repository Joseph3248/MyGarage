import { notFound } from "next/navigation";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { ServiceForm } from "@/components/ServiceForm";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { deleteService, setServiceActive, updateService } from "../actions";

export default async function EditService({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const s = await db.service.findUnique({ where: { id } });
  if (!s) notFound();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 max-w-xl">
        <h1 className="text-2xl sm:text-3xl font-semibold">Editar servicio</h1>
        <div className="flex items-center gap-2">
          <form action={setServiceActive.bind(null, id, !s.active)}>
            <button className="btn btn-ghost">{s.active ? "Ocultar" : "Mostrar de nuevo"}</button>
          </form>
          <ConfirmDelete action={deleteService.bind(null, id)} what={`el servicio ${s.name}`} />
        </div>
      </div>
      {!s.active && <p className="text-sm text-muted max-w-xl">Este servicio está oculto: no aparece al agregar conceptos a una orden.</p>}
      <ServiceForm action={updateService.bind(null, id)} service={{ name: s.name, price: s.price }} />
    </div>
  );
}
