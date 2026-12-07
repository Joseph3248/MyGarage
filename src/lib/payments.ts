export const METHODS = ["CASH", "CARD", "TRANSFER", "OTHER"] as const;
export type Method = (typeof METHODS)[number];

export const METHOD_LABEL: Record<Method, string> = {
  CASH: "Efectivo",
  CARD: "Tarjeta",
  TRANSFER: "Transferencia",
  OTHER: "Otro",
};

export const isMethod = (m: string): m is Method => (METHODS as readonly string[]).includes(m);

/** Redondea a centavos para evitar errores de coma flotante al sumar. */
export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export const paidTotal = (payments: { amount: number }[]) => round2(payments.reduce((t, p) => t + p.amount, 0));

/** Saldo pendiente (negativo = el cliente pagó de más). */
export const balanceOf = (total: number, payments: { amount: number }[]) => round2(total - paidTotal(payments));

export type PayState = "NONE" | "UNPAID" | "PARTIAL" | "PAID";

export function payState(total: number, payments: { amount: number }[]): PayState {
  const paid = paidTotal(payments);
  if (total <= 0.004) return paid > 0 ? "PAID" : "NONE"; // sin conceptos aún: nada que cobrar
  if (paid <= 0.004) return "UNPAID";
  return balanceOf(total, payments) > 0.004 ? "PARTIAL" : "PAID";
}

export const PAY_LABEL: Record<PayState, string> = { NONE: "", UNPAID: "Sin pago", PARTIAL: "Abonado", PAID: "Pagado" };
export const PAY_STYLE: Record<PayState, string> = {
  NONE: "",
  UNPAID: "bg-danger/15 text-danger",
  PARTIAL: "bg-[#ff9f0a]/15 text-[#ff9f0a]",
  PAID: "bg-[#30d158]/15 text-[#248a3d]",
};
