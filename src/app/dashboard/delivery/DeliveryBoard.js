"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Download, Printer, Phone, MapPin, User, Truck, PackageCheck, CheckSquare, Square, MessageCircle } from "lucide-react";
import SubmitButton from "@/components/SubmitButton";
import StatusBadge from "@/components/StatusBadge";
import { formatMoney, waLink, STATUS_META } from "@/lib/utils";

const NEXT = { CONFIRMED: "PACKING", PACKING: "DISPATCHED", DISPATCHED: "DELIVERED" };

export default function DeliveryBoard({ tab, orders, counts, bulkAction }) {
  const [selected, setSelected] = useState(() => new Set(orders.map((o) => o.id)));
  const [state, formAction] = useActionState(bulkAction, null);
  const ids = [...selected].filter((id) => orders.some((o) => o.id === id));
  const query = ids.join(",");

  const toggle = (id) => {
    const s = new Set(selected);
    s.has(id) ? s.delete(id) : s.add(id);
    setSelected(s);
  };
  const allSelected = ids.length === orders.length && orders.length > 0;

  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-xl bg-slate-200/60 p-1 sm:inline-flex">
        <Link href="/dashboard/delivery" className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${tab === "ready" ? "bg-white shadow-sm" : "text-slate-600"}`}>
          <PackageCheck size={16} /> To deliver <span className="rounded-full bg-slate-900 px-1.5 text-xs text-white">{counts.ready}</span>
        </Link>
        <Link href="/dashboard/delivery?tab=dispatched" className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${tab === "dispatched" ? "bg-white shadow-sm" : "text-slate-600"}`}>
          <Truck size={16} /> With courier <span className="rounded-full bg-slate-900 px-1.5 text-xs text-white">{counts.dispatched}</span>
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="card p-12 text-center text-slate-400">
          <Truck size={36} className="mx-auto mb-2" />
          {tab === "ready" ? "Nothing to deliver right now. Confirm pending orders to see them here." : "No orders are with the courier."}
        </div>
      ) : (
        <>
          <div className="card sticky top-16 z-20 flex flex-wrap items-center gap-2 p-3 lg:top-4">
            <button type="button" onClick={() => setSelected(allSelected ? new Set() : new Set(orders.map((o) => o.id)))}
              className="btn btn-outline btn-sm">
              {allSelected ? <CheckSquare size={14} /> : <Square size={14} />} {ids.length} selected
            </button>
            <a href={ids.length ? `/api/export?ids=${query}` : undefined} aria-disabled={!ids.length}
              className={`btn btn-outline btn-sm ${!ids.length ? "pointer-events-none opacity-50" : ""}`}>
              <Download size={14} /> Export CSV / Excel
            </a>
            <a href={ids.length ? `/print/labels?ids=${query}` : undefined} target="_blank" aria-disabled={!ids.length}
              className={`btn btn-outline btn-sm ${!ids.length ? "pointer-events-none opacity-50" : ""}`}>
              <Printer size={14} /> Print shipping labels
            </a>
            <form action={formAction} className="ml-auto">
              {ids.map((id) => <input key={id} type="hidden" name="ids" value={id} />)}
              <input type="hidden" name="status" value="NEXT" />
              <SubmitButton className="btn btn-brand btn-sm" disabled={!ids.length} pendingText="Updating…">
                {tab === "dispatched" ? "Mark selected as Delivered" : "Move selected to next step"}
              </SubmitButton>
            </form>
            {(state?.message || state?.error) && (
              <p className="w-full text-sm">
                {state.message && <span className="text-emerald-700">{state.message} </span>}
                {state.error && <span className="text-rose-600">{state.error}</span>}
              </p>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {orders.map((o) => {
              const isSel = selected.has(o.id);
              const codDue = o.payment_status !== "PAID";
              return (
                <div key={o.id} className={`card overflow-hidden transition ${isSel ? "ring-2 ring-brand-500" : ""}`}>
                  <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
                    <input type="checkbox" checked={isSel} onChange={() => toggle(o.id)} className="h-4 w-4" aria-label="Select order" />
                    <Link href={`/dashboard/orders/${o.id}`} className="font-mono text-sm font-bold hover:underline">{o.code}</Link>
                    <span className="ml-auto"><StatusBadge status={o.status} /></span>
                  </div>
                  <div className="space-y-3 p-4">
                    <div className="flex gap-3">
                      <User size={18} className="mt-0.5 shrink-0 text-slate-400" />
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Name</p>
                        <p className="font-semibold">{o.customer_name}</p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <MapPin size={18} className="mt-0.5 shrink-0 text-slate-400" />
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Address</p>
                        <p className="whitespace-pre-line text-sm">{o.address}{o.city ? `,\n${o.city}` : ""}</p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <Phone size={18} className="mt-0.5 shrink-0 text-slate-400" />
                      <div className="flex-1">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Phone</p>
                        <a href={`tel:${o.phone}`} className="font-semibold text-brand-600">{o.phone}</a>
                      </div>
                      <a href={waLink(o.phone, `Hi ${o.customer_name}, regarding your order ${o.code}`)} target="_blank" rel="noreferrer"
                        className="btn btn-whatsapp btn-sm self-end"><MessageCircle size={14} /></a>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                      {o.items.map((it) => (
                        <p key={it.id}>{it.qty} × {it.product_name} <b>({it.size} / {it.color})</b></p>
                      ))}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className={`badge ${codDue ? "bg-orange-50 text-orange-700 ring-orange-200" : "bg-emerald-50 text-emerald-700 ring-emerald-200"}`}>
                        {codDue ? `COLLECT ${formatMoney(o.total)}` : "PAID"}
                      </span>
                      {NEXT[o.status] && <span className="text-xs text-slate-400">Next: {STATUS_META[NEXT[o.status]].label}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
