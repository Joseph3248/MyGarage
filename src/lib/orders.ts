export const STATUSES = ["PENDING", "IN_PROGRESS", "READY", "DELIVERED"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  PENDING: "Pendiente",
  IN_PROGRESS: "En proceso",
  READY: "Listo",
  DELIVERED: "Entregado",
};

export const STATUS_STYLE: Record<Status, string> = {
  PENDING: "bg-[#ff9f0a]/15 text-[#ff9f0a]",
  IN_PROGRESS: "bg-[#0a84ff]/15 text-[#0a84ff]",
  READY: "bg-[#30d158]/15 text-[#248a3d]",
  DELIVERED: "bg-black/5 text-muted dark:bg-white/10",
};

export const isStatus = (s: string): s is Status => (STATUSES as readonly string[]).includes(s);

// Colones costarricenses: sin decimales salvo que el monto los tenga (₡25 000, ₡1 500,50)
const colones = (n: number) =>
  new Intl.NumberFormat("es-CR", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Math.abs(n));

export const money = (n: number) => `${n < 0 ? "-" : ""}₡${colones(n)}`;

// Las fuentes estándar de los PDF no incluyen el símbolo ₡, así que ahí se usa el código ISO
export const moneyPdf = (n: number) => `${n < 0 ? "-" : ""}CRC ${colones(n)}`;

export const orderTotal = (items: { quantity: number; unitPrice: number }[]) =>
  items.reduce((t, i) => t + i.quantity * i.unitPrice, 0);
