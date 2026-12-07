import { STATUS_LABEL, STATUS_STYLE, isStatus } from "@/lib/orders";

export function StatusBadge({ status }: { status: string }) {
  const s = isStatus(status) ? status : "PENDING";
  return <span className={`text-xs font-medium rounded-full px-2.5 py-1 whitespace-nowrap ${STATUS_STYLE[s]}`}>{STATUS_LABEL[s]}</span>;
}
