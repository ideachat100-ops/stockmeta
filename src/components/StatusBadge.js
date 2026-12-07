import { STATUS_META } from "@/lib/utils";

export default function StatusBadge({ status }) {
  const m = STATUS_META[status] || { label: status, cls: "bg-slate-100 text-slate-700 ring-slate-200" };
  return <span className={`badge ${m.cls}`}>{m.label}</span>;
}

export function PaymentBadge({ order }) {
  if (order.payment_status === "PAID") return <span className="badge bg-emerald-50 text-emerald-700 ring-emerald-200">Paid</span>;
  if (order.payment_method === "COD") return <span className="badge bg-orange-50 text-orange-700 ring-orange-200">COD</span>;
  return <span className="badge bg-sky-50 text-sky-700 ring-sky-200">Bank – verify</span>;
}
