import { PAY_LABEL, PAY_STYLE, type PayState } from "@/lib/payments";

export function PayBadge({ state }: { state: PayState }) {
  if (state === "NONE") return null;
  return <span className={`text-xs font-medium rounded-full px-2.5 py-1 whitespace-nowrap ${PAY_STYLE[state]}`}>{PAY_LABEL[state]}</span>;
}
