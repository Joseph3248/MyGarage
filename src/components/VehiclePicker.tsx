"use client";

import { useMemo, useState } from "react";

export type PickerVehicle = {
  id: string; plate: string; brand: string; model: string; year: number;
  customerName: string; customerId: string | null;
};

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Buscador de vehículo: filtra al escribir por placa, marca, modelo, cliente o cédula. */
export function VehiclePicker({
  vehicles, defaultId, error,
}: { vehicles: PickerVehicle[]; defaultId?: string; error?: string }) {
  const [selected, setSelected] = useState<PickerVehicle | null>(
    vehicles.find((v) => v.id === defaultId) ?? null,
  );
  const [q, setQ] = useState("");

  const results = useMemo(() => {
    const tokens = norm(q).split(/\s+/).filter(Boolean);
    const list = tokens.length
      ? vehicles.filter((v) => {
          const hay = norm(`${v.plate} ${v.brand} ${v.model} ${v.year} ${v.customerName} ${v.customerId ?? ""}`);
          return tokens.every((t) => hay.includes(t));
        })
      : vehicles;
    return list.slice(0, 8);
  }, [q, vehicles]);

  return (
    <div>
      <label className="label" htmlFor="vehicle-search">Vehículo</label>
      <input type="hidden" name="vehicleId" value={selected?.id ?? ""} />

      {selected ? (
        <div className="input flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium truncate">
              {selected.brand} {selected.model} {selected.year}
              <span className="font-mono text-xs bg-surface rounded-md px-2 py-0.5 ml-2">{selected.plate}</span>
            </p>
            <p className="text-sm text-muted truncate">{selected.customerName}</p>
          </div>
          <button type="button" className="text-accent text-sm shrink-0 cursor-pointer py-2"
            onClick={() => { setSelected(null); setQ(""); }}>
            Cambiar
          </button>
        </div>
      ) : (
        <>
          <input
            id="vehicle-search" type="search" autoComplete="off" autoFocus={!defaultId}
            placeholder="Buscar por placa, carro o cliente…" className="input"
            value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); if (results[0]) setSelected(results[0]); }
            }}
          />
          <ul className="card mt-2 overflow-hidden max-h-72 overflow-y-auto" role="listbox">
            {results.length === 0 && <li className="px-4 py-3 text-sm text-muted">Sin resultados para “{q}”.</li>}
            {results.map((v) => (
              <li key={v.id} className="row" role="option" aria-selected={false}>
                <button type="button" onClick={() => setSelected(v)}
                  className="w-full text-left px-4 py-3 hover:bg-bg transition-colors flex items-center justify-between gap-3 cursor-pointer">
                  <span className="min-w-0">
                    <span className="block font-medium truncate">{v.brand} {v.model} <span className="text-muted font-normal">{v.year}</span></span>
                    <span className="block text-sm text-muted truncate">{v.customerName}</span>
                  </span>
                  <span className="font-mono text-xs bg-bg rounded-md px-2 py-1 shrink-0">{v.plate}</span>
                </button>
              </li>
            ))}
          </ul>
          {vehicles.length > 8 && !q && <p className="text-xs text-muted mt-1 ml-1">Escribe para filtrar entre {vehicles.length} vehículos.</p>}
        </>
      )}
      {error && <p className="text-sm mt-1 ml-1 text-danger">{error}</p>}
    </div>
  );
}
