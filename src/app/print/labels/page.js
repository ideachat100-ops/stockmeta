import Link from "next/link";
import { requireBusiness } from "@/lib/auth";
import { db, plainAll } from "@/lib/db";
import { formatMoney, fileUrl } from "@/lib/utils";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shipping labels" };

export default async function LabelsPage({ searchParams }) {
  const business = await requireBusiness();
  const sp = await searchParams;
  const ids = String(sp?.ids || "")
    .split(",")
    .map(Number)
    .filter(Boolean)
    .slice(0, 200);

  const orders = ids.length
    ? plainAll(
        db
          .prepare(`SELECT * FROM orders WHERE business_id = ? AND id IN (${ids.map(() => "?").join(",")}) ORDER BY id`)
          .all(business.id, ...ids)
      )
    : [];
  const items = orders.length
    ? plainAll(
        db
          .prepare(`SELECT order_id, SUM(qty) AS pcs FROM order_items WHERE order_id IN (${orders.map(() => "?").join(",")}) GROUP BY order_id`)
          .all(...orders.map((o) => o.id))
      )
    : [];
  const pcs = Object.fromEntries(items.map((i) => [i.order_id, i.pcs]));

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white">
      <style>{`@page { size: A4; margin: 8mm; } @media print { .label { break-inside: avoid; } }`}</style>
      <div className="no-print sticky top-0 z-10 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3">
        <Link href="/dashboard/delivery" className="btn btn-outline btn-sm">← Back</Link>
        <p className="flex-1 text-sm text-slate-600">{orders.length} label(s) · A4, 2 per row</p>
        <PrintButton label="Print labels" />
      </div>

      {orders.length === 0 ? (
        <p className="p-10 text-center text-slate-500">No orders selected.</p>
      ) : (
        <div className="mx-auto grid max-w-[210mm] grid-cols-1 gap-4 p-4 sm:grid-cols-2 print:grid-cols-2 print:gap-3 print:p-0">
          {orders.map((o) => {
            const cod = o.payment_status !== "PAID";
            return (
              <div key={o.id} className="label flex flex-col rounded-lg border-2 border-dashed border-slate-800 bg-white p-4 text-slate-900">
                <div className="flex items-center gap-2 border-b border-slate-300 pb-2">
                  {business.logo && <img src={fileUrl(business.logo)} alt="" className="h-9 w-9 rounded object-cover" />}
                  <div className="min-w-0 flex-1 text-[11px] leading-tight">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">From</p>
                    <p className="text-sm font-bold">{business.name}</p>
                    <p className="truncate">{business.address}</p>
                    <p>{business.phone}</p>
                  </div>
                </div>
                <div className="flex-1 py-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Deliver to</p>
                  <p className="text-lg font-extrabold leading-tight">{o.customer_name}</p>
                  <p className="mt-1 whitespace-pre-line text-sm leading-snug">{o.address}</p>
                  {o.city && <p className="text-sm font-bold uppercase">{o.city}</p>}
                  <p className="mt-1 text-base font-bold">☎ {o.phone}</p>
                </div>
                <div className="flex items-end justify-between border-t border-slate-300 pt-2">
                  <div>
                    <p className="font-mono text-base font-extrabold tracking-wider">{o.code}</p>
                    <p className="text-[11px] text-slate-600">{pcs[o.id] || 0} item(s){o.invoice_no ? ` · ${o.invoice_no}` : ""}</p>
                  </div>
                  <div className={`rounded-md px-2.5 py-1 text-right ${cod ? "bg-slate-900 text-white" : "border-2 border-slate-900"}`}>
                    <p className="text-[9px] font-bold uppercase">{cod ? "Cash on delivery" : "Prepaid"}</p>
                    <p className="text-sm font-extrabold">{cod ? formatMoney(o.total) : "PAID"}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
