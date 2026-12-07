"use client";

import Link from "next/link";
import { useKeepForm } from "@/lib/useKeepForm";
import { Field } from "./Field";
import { VehiclePicker, type PickerVehicle } from "./VehiclePicker";
import type { FormState } from "@/lib/validators";

type Act = (s: FormState, fd: FormData) => Promise<FormState>;

const DURATIONS = [30, 60, 90, 120, 180, 240, 480];
const durLabel = (m: number) => (m < 60 ? `${m} min` : m % 60 === 0 ? `${m / 60} h` : `${Math.floor(m / 60)} h ${m % 60} min`);

export function AppointmentForm({
  action, vehicles, defaults, cancelHref, submitLabel, suggestions = [],
}: {
  suggestions?: string[];
  action: Act;
  vehicles: PickerVehicle[];
  defaults: { vehicleId?: string; date: string; time: string; durationMin: number; reason: string; notes: string };
  cancelHref: string;
  submitLabel: string;
}) {
  const { state, pending, formProps } = useKeepForm(action);
  const fe = state?.fieldErrors;
  return (
    <form {...formProps} className="card p-5 sm:p-6 space-y-4 max-w-xl">
      <VehiclePicker vehicles={vehicles} defaultId={defaults.vehicleId} error={fe?.vehicleId?.[0]} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha" name="date" type="date" required defaultValue={defaults.date} errors={fe?.date} />
        <Field label="Hora" name="time" type="time" step="900" required defaultValue={defaults.time} errors={fe?.time} />
      </div>
      <div>
        <label className="label" htmlFor="durationMin">Duración estimada</label>
        <select id="durationMin" name="durationMin" className="input" defaultValue={defaults.durationMin}>
          {DURATIONS.map((m) => <option key={m} value={m}>{durLabel(m)}</option>)}
        </select>
        {fe?.durationMin?.[0] && <p className="text-sm mt-1 ml-1 text-danger">{fe.durationMin[0]}</p>}
      </div>
      <div>
        <label className="label" htmlFor="reason">Motivo</label>
        <input id="reason" name="reason" list="appt-reasons" required defaultValue={defaults.reason} className="input" placeholder="Cambio de aceite" />
        <datalist id="appt-reasons">
          {(suggestions.length ? suggestions : ["Cambio de aceite", "Revisión de frenos", "Diagnóstico", "Alineación y balanceo", "Revisión general", "Cambio de llantas"]).map((t) => <option key={t} value={t} />)}
        </datalist>
        {fe?.reason?.[0] && <p className="text-sm mt-1 ml-1 text-danger">{fe.reason[0]}</p>}
      </div>
      <div>
        <label className="label" htmlFor="notes">Notas (opcional)</label>
        <textarea id="notes" name="notes" rows={2} defaultValue={defaults.notes} className="input" />
        {fe?.notes?.[0] && <p className="text-sm mt-1 ml-1 text-danger">{fe.notes[0]}</p>}
      </div>
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      <div className="flex gap-3">
        <button className="btn" disabled={pending}>{pending ? "Guardando…" : submitLabel}</button>
        <Link href={cancelHref} className="btn btn-ghost">Cancelar</Link>
      </div>
    </form>
  );
}
