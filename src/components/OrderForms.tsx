"use client";

import { useState } from "react";
import { useKeepForm } from "@/lib/useKeepForm";
import Link from "next/link";
import { Field } from "./Field";
import { VehiclePicker, type PickerVehicle } from "./VehiclePicker";
import type { FormState } from "@/lib/validators";

type Act = (s: FormState, fd: FormData) => Promise<FormState>;

export function NewOrderForm({
  action, vehicles, mechanics, defaultVehicleId, isAdmin,
}: {
  action: Act;
  vehicles: PickerVehicle[];
  mechanics: { id: string; name: string }[];
  defaultVehicleId?: string;
  isAdmin: boolean;
}) {
  const { state, pending, formProps } = useKeepForm(action);
  const fe = state?.fieldErrors;
  return (
    <form {...formProps} className="card p-5 sm:p-6 space-y-4 max-w-xl">
      <VehiclePicker vehicles={vehicles} defaultId={defaultVehicleId} error={fe?.vehicleId?.[0]} />
      <div>
        <label className="label" htmlFor="complaint">Problema reportado</label>
        <textarea id="complaint" name="complaint" rows={3} required className="input" />
        {fe?.complaint?.[0] && <p className="text-sm mt-1 ml-1 text-danger">{fe.complaint[0]}</p>}
      </div>
      <Field label="Kilometraje (opcional)" name="mileage" type="number" errors={fe?.mileage} />
      {isAdmin && (
        <div>
          <label className="label" htmlFor="mechanicId">Mecánico</label>
          <select id="mechanicId" name="mechanicId" className="input" defaultValue="">
            <option value="">Sin asignar</option>
            {mechanics.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      )}
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      <div className="flex gap-3">
        <button className="btn" disabled={pending}>{pending ? "Creando…" : "Crear orden"}</button>
        <Link href="/orders" className="btn btn-ghost">Cancelar</Link>
      </div>
    </form>
  );
}

export type OrderPart = { id: string; code: string; name: string; price: number; stock: number };

export type OrderService = { id: string; name: string; price: number };

export function ItemForm({ action, parts, services }: { action: Act; parts: OrderPart[]; services: OrderService[] }) {
  const [partId, setPartId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [price, setPrice] = useState("");
  const { state, pending, formProps } = useKeepForm(action, {
    onSuccess: () => { setPartId(""); setServiceId(""); setDescription(""); setQuantity("1"); setPrice(""); },
  });
  const fe = state?.fieldErrors;
  const part = parts.find((p) => p.id === partId);

  function pickService(id: string) {
    setServiceId(id);
    setPartId("");
    const s = services.find((x) => x.id === id);
    if (s) { setDescription(s.name); setPrice(String(s.price)); setQuantity("1"); }
  }

  function pick(id: string) {
    setPartId(id);
    if (id) setServiceId("");
    const p = parts.find((x) => x.id === id);
    if (p) { setDescription(p.name); setPrice(String(p.price)); }
  }

  return (
    <form {...formProps} className="p-4 sm:p-5 space-y-3 border-t border-line">
      {services.length > 0 && (
        <div>
          <label className="label" htmlFor="serviceId">Servicio del catálogo (opcional)</label>
          <select id="serviceId" className="input" value={serviceId} onChange={(e) => pickService(e.target.value)}>
            <option value="">— Elegir servicio —</option>
            {services.map((s) => <option key={s.id} value={s.id}>{s.name} · ₡{s.price.toLocaleString("es-CR")}</option>)}
          </select>
        </div>
      )}
      {parts.length > 0 && (
        <div>
          <label className="label" htmlFor="partId">Repuesto del inventario (opcional)</label>
          <select id="partId" name="partId" className="input" value={partId} onChange={(e) => pick(e.target.value)}>
            <option value="">— Servicio o concepto libre —</option>
            {parts.map((p) => (
              <option key={p.id} value={p.id} disabled={p.stock === 0}>
                {p.code} · {p.name} ({p.stock === 0 ? "agotado" : `${p.stock} en stock`})
              </option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label className="label" htmlFor="description">Servicio o pieza</label>
        <input id="description" name="description" required className="input" placeholder="Cambio de aceite"
          value={description} onChange={(e) => setDescription(e.target.value)} />
        {fe?.description?.[0] && <p className="text-sm mt-1 ml-1 text-danger">{fe.description[0]}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="quantity">Cantidad</label>
          <input id="quantity" name="quantity" type="number" required className="input" min={1}
            max={part ? part.stock : undefined} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          {fe?.quantity?.[0] && <p className="text-sm mt-1 ml-1 text-danger">{fe.quantity[0]}</p>}
        </div>
        <div>
          <label className="label" htmlFor="unitPrice">Precio unitario</label>
          <input id="unitPrice" name="unitPrice" type="number" step="1" required className="input" placeholder="0"
            value={price} onChange={(e) => setPrice(e.target.value)} />
          {fe?.unitPrice?.[0] && <p className="text-sm mt-1 ml-1 text-danger">{fe.unitPrice[0]}</p>}
        </div>
      </div>
      <button className="btn btn-ghost w-full" disabled={pending}>{pending ? "Agregando…" : "Agregar concepto"}</button>
    </form>
  );
}

export function MetaForm({
  action, notes, mechanicId, mechanics, isAdmin,
}: {
  action: Act; notes: string | null; mechanicId: string | null;
  mechanics: { id: string; name: string }[]; isAdmin: boolean;
}) {
  const { pending, formProps } = useKeepForm(action);
  return (
    <form {...formProps} className="space-y-3">
      {isAdmin && (
        <div>
          <label className="label" htmlFor="mechanicId">Mecánico asignado</label>
          <select id="mechanicId" name="mechanicId" className="input" defaultValue={mechanicId ?? ""}>
            <option value="">Sin asignar</option>
            {mechanics.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      )}
      <div>
        <label className="label" htmlFor="notes">Notas del trabajo</label>
        <textarea id="notes" name="notes" rows={3} className="input" defaultValue={notes ?? ""} />
      </div>
      <button className="btn btn-ghost" disabled={pending}>{pending ? "Guardando…" : "Guardar notas"}</button>
    </form>
  );
}
