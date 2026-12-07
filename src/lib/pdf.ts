import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { STATUS_LABEL, isStatus, moneyPdf, orderTotal } from "./orders";

export type DocType = "cotizacion" | "comprobante";

export type PdfOrder = {
  number: number;
  status: string;
  complaint: string;
  mileage: number | null;
  notes: string | null;
  createdAt: Date;
  vehicle: { plate: string; brand: string; model: string; year: number; color: string | null };
  customer: { name: string; idNumber: string | null; phone: string; email: string | null };
  mechanic: string | null;
  items: { description: string; quantity: number; unitPrice: number }[];
  paid: number;
};

const INK = rgb(0.114, 0.114, 0.122);
const MUTED = rgb(0.43, 0.43, 0.45);
const LINE = rgb(0.9, 0.9, 0.92);
const ACCENT = rgb(0, 0.443, 0.89);
const W = 595.28, H = 841.89, M = 48; // A4

export async function buildOrderPdf(o: PdfOrder, type: DocType): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const chars = new Set(regular.getCharacterSet());

  // Las fuentes estándar solo codifican WinAnsi: lo demás se sustituye por "?"
  const safe = (s: string) => Array.from(s.replace(/[\r\n\t]+/g, " ")).map((c) => (chars.has(c.codePointAt(0)!) ? c : "?")).join("");
  const wrap = (text: string, font: PDFFont, size: number, max: number) => {
    const lines: string[] = [];
    let cur = "";
    for (const word of safe(text).split(" ")) {
      const next = cur ? `${cur} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= max) cur = next;
      else { if (cur) lines.push(cur); cur = word; }
    }
    if (cur) lines.push(cur);
    return lines.length ? lines : [""];
  };

  const shop = {
    name: process.env.TALLER_NOMBRE || "My Garage",
    phone: process.env.TALLER_TELEFONO || "",
    address: process.env.TALLER_DIRECCION || "",
  };
  const isQuote = type === "cotizacion";
  const title = isQuote ? "Cotización" : "Comprobante de servicio";
  const docNo = `${isQuote ? "C" : "O"}-${String(o.number).padStart(4, "0")}`;

  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;
  const text = (t: string, x: number, size = 10, font = regular, color = INK) =>
    page.drawText(safe(t), { x, y, size, font, color });
  const right = (t: string, xr: number, size = 10, font = regular, color = INK) =>
    page.drawText(safe(t), { x: xr - font.widthOfTextAtSize(safe(t), size), y, size, font, color });
  const rule = (gap = 10) => {
    y -= gap;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: LINE });
    y -= gap;
  };
  const ensure = (need: number) => {
    if (y - need < M + 40) { page = doc.addPage([W, H]); y = H - M; }
  };

  // Encabezado
  text(shop.name, M, 20, bold);
  right(title, W - M, 16, bold, ACCENT);
  y -= 16;
  if (shop.address) { text(shop.address, M, 9, regular, MUTED); }
  right(`N.º ${docNo}`, W - M, 10, regular, MUTED);
  y -= 12;
  if (shop.phone) { text(shop.phone, M, 9, regular, MUTED); }
  right(o.createdAt.toLocaleDateString("es-CR", { dateStyle: "long" }), W - M, 10, regular, MUTED);
  rule(14);

  // Cliente y vehículo, en dos columnas
  const colB = W / 2 + 10;
  const top = y;
  text("CLIENTE", M, 8, bold, MUTED);
  y -= 15; text(o.customer.name, M, 12, bold);
  const cust = [
    o.customer.idNumber ? `Cédula: ${o.customer.idNumber}` : null,
    `Teléfono: ${o.customer.phone}`,
    o.customer.email,
  ].filter(Boolean) as string[];
  for (const l of cust) { y -= 14; text(l, M, 10, regular, MUTED); }
  const leftBottom = y;

  y = top;
  text("VEHÍCULO", colB, 8, bold, MUTED);
  y -= 15; text(`${o.vehicle.brand} ${o.vehicle.model} ${o.vehicle.year}`, colB, 12, bold);
  const veh = [
    `Placa: ${o.vehicle.plate}`,
    o.vehicle.color ? `Color: ${o.vehicle.color}` : null,
    o.mileage != null ? `Kilometraje: ${o.mileage.toLocaleString("es-CR")} km` : null,
  ].filter(Boolean) as string[];
  for (const l of veh) { y -= 14; text(l, colB, 10, regular, MUTED); }
  y = Math.min(y, leftBottom);
  rule(14);

  // Problema reportado
  text("TRABAJO SOLICITADO", M, 8, bold, MUTED);
  for (const l of wrap(o.complaint, regular, 10.5, W - 2 * M)) { ensure(16); y -= 15; text(l, M, 10.5); }
  y -= 6;
  if (!isQuote) {
    const st = isStatus(o.status) ? STATUS_LABEL[o.status] : o.status;
    y -= 10; text(`Estado: ${st}${o.mechanic ? `   ·   Mecánico: ${o.mechanic}` : ""}`, M, 9.5, regular, MUTED);
  }
  y -= 22;

  // Tabla de conceptos
  const xQty = W - M - 170, xPrice = W - M - 90, xTot = W - M;
  const descW = xQty - M - 30;
  const header = () => {
    page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: 22, color: rgb(0.96, 0.96, 0.97) });
    y += 0; text("DESCRIPCIÓN", M + 8, 8, bold, MUTED);
    right("CANT.", xQty + 20, 8, bold, MUTED);
    right("PRECIO", xPrice + 20, 8, bold, MUTED);
    right("IMPORTE", xTot - 8, 8, bold, MUTED);
    y -= 24;
  };
  ensure(60); header();
  if (o.items.length === 0) { text("Sin conceptos registrados.", M + 8, 10, regular, MUTED); y -= 20; }
  for (const i of o.items) {
    const lines = wrap(i.description, regular, 10, descW);
    ensure(lines.length * 13 + 14);
    if (y > H - M - 5) header();
    const rowTop = y;
    lines.forEach((l, k) => { y = rowTop - k * 13; text(l, M + 8, 10); });
    y = rowTop;
    right(String(i.quantity), xQty + 20, 10);
    right(moneyPdf(i.unitPrice), xPrice + 20, 10);
    right(moneyPdf(i.quantity * i.unitPrice), xTot - 8, 10);
    y = rowTop - lines.length * 13 - 4;
    page.drawLine({ start: { x: M, y: y + 4 }, end: { x: W - M, y: y + 4 }, thickness: 0.4, color: LINE });
    y -= 8;
  }

  // Total
  ensure(60);
  y -= 8;
  text("Total", xPrice - 50, 12, bold);
  const total = orderTotal(o.items);
  right(moneyPdf(total), xTot - 8, 15, bold, ACCENT);
  y -= 30;

  // El comprobante muestra lo pagado y lo que queda por pagar
  if (!isQuote) {
    const balance = Math.round((total - o.paid) * 100) / 100;
    ensure(60);
    text("Pagado", xPrice - 50, 10.5, regular, MUTED);
    right(moneyPdf(o.paid), xTot - 8, 10.5, regular, MUTED);
    y -= 18;
    text(balance > 0.004 ? "Saldo pendiente" : "Saldo", xPrice - 50, 11, bold);
    right(moneyPdf(Math.max(0, balance)), xTot - 8, 11, bold, balance > 0.004 ? rgb(0.84, 0, 0.08) : INK);
    y -= 30;
  }

  if (o.notes) {
    ensure(40);
    text("NOTAS", M, 8, bold, MUTED);
    for (const l of wrap(o.notes, regular, 9.5, W - 2 * M)) { ensure(14); y -= 13; text(l, M, 9.5, regular, MUTED); }
  }

  // Pie de página en todas las hojas
  const pages = doc.getPages();
  pages.forEach((p, idx) => {
    const note = isQuote ? "Cotización válida por 15 días. Los precios pueden variar si el diagnóstico cambia." : "Gracias por su preferencia.";
    p.drawText(safe(note), { x: M, y: 30, size: 8, font: regular, color: MUTED });
    const pg = `${idx + 1} / ${pages.length}`;
    p.drawText(pg, { x: W - M - regular.widthOfTextAtSize(pg, 8), y: 30, size: 8, font: regular, color: MUTED });
  });

  return doc.save();
}
