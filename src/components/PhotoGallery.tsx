"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { deletePhoto } from "@/app/(app)/orders/actions";
import { ConfirmDelete } from "./ConfirmDelete";

type Photo = { id: string; createdAt: string };

const MAX_SIDE = 1600;

/** Reduce la foto en el navegador (máx. 1600 px, JPEG 80 %) para ahorrar datos y espacio. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.8));
    if (blob) return blob;
  } catch { /* si no se puede reducir, se envía tal cual */ }
  return file;
}

export function PhotoGallery({ orderId, photos }: { orderId: string; photos: Photo[] }) {
  const router = useRouter();
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [open, setOpen] = useState<number | null>(null);

  const src = (id: string) => `/orders/${orderId}/photos/${id}`;

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files);
    const errs: string[] = [];
    for (let i = 0; i < list.length; i++) {
      setProgress(`Subiendo ${i + 1} de ${list.length}…`);
      try {
        const blob = await shrink(list[i]);
        const fd = new FormData();
        fd.append("file", blob, "foto.jpg");
        const res = await fetch(`/orders/${orderId}/photos`, { method: "POST", body: fd });
        if (!res.ok) errs.push((await res.json().catch(() => null))?.error ?? "No se pudo subir una foto");
      } catch {
        errs.push("Falló la conexión al subir una foto");
      }
    }
    setErrors([...new Set(errs)]);
    setProgress(null);
    if (camera.current) camera.current.value = "";
    if (gallery.current) gallery.current.value = "";
    router.refresh();
  }

  // Visor: Esc cierra, flechas navegan
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((o) => (o === null ? o : Math.min(o + 1, photos.length - 1)));
      if (e.key === "ArrowLeft") setOpen((o) => (o === null ? o : Math.max(o - 1, 0)));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, photos.length]);

  // Si se borra la foto abierta, cierra o retrocede el visor
  useEffect(() => {
    if (open !== null && open >= photos.length) setOpen(photos.length ? photos.length - 1 : null);
  }, [photos.length, open]);

  const current = open !== null ? photos[open] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn" disabled={progress !== null} onClick={() => camera.current?.click()}>📷 Cámara</button>
        <button type="button" className="btn btn-ghost" disabled={progress !== null} onClick={() => gallery.current?.click()}>🖼️ Galería</button>
        <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => upload(e.target.files)} />
        <input ref={gallery} type="file" accept="image/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
      </div>
      {progress && <p className="text-sm text-muted">{progress}</p>}
      {errors.map((e) => <p key={e} className="text-sm text-danger">{e}</p>)}

      {photos.length === 0 ? (
        <p className="text-sm text-muted">Sin fotos. Toma fotos al recibir el vehículo para dejar constancia de su estado.</p>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {photos.map((p, i) => (
            <button key={p.id} type="button" onClick={() => setOpen(i)}
              className="relative aspect-square overflow-hidden rounded-xl bg-bg cursor-pointer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src(p.id)} alt={`Foto ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {current && (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col" role="dialog" aria-label="Visor de fotos">
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-white">
            <span className="text-sm" suppressHydrationWarning>
              {open! + 1} / {photos.length} · {new Date(current.createdAt).toLocaleString("es-CR", { dateStyle: "medium", timeStyle: "short" })}
            </span>
            <div className="flex items-center gap-3">
              <ConfirmDelete action={deletePhoto.bind(null, orderId, current.id)} what="esta foto" label="Eliminar" />
              <button type="button" className="btn btn-ghost !text-white !bg-white/15" onClick={() => setOpen(null)}>Cerrar</button>
            </div>
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center px-2 pb-4 relative" onClick={() => setOpen(null)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src(current.id)} alt="Foto del vehículo" className="max-h-full max-w-full object-contain rounded-lg" onClick={(e) => e.stopPropagation()} />
            {open! > 0 && (
              <button type="button" aria-label="Anterior" onClick={(e) => { e.stopPropagation(); setOpen(open! - 1); }}
                className="absolute left-2 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-white/20 text-white text-2xl cursor-pointer">‹</button>
            )}
            {open! < photos.length - 1 && (
              <button type="button" aria-label="Siguiente" onClick={(e) => { e.stopPropagation(); setOpen(open! + 1); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-white/20 text-white text-2xl cursor-pointer">›</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
