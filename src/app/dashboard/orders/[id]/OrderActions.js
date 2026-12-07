"use client";

import { useActionState, useEffect, useState } from "react";
import { Check, X, RotateCcw, MessageCircle, ArrowRight } from "lucide-react";
import SubmitButton from "@/components/SubmitButton";
import ConfirmButton from "@/components/ConfirmButton";
import { STATUS_META, waLink, whatsappStatusMessage } from "@/lib/utils";

export default function OrderActions({ order, allowed, businessName, action }) {
  const [state, formAction] = useActionState(action, null);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const forward = allowed.filter((s) => s !== "CANCELLED" && s !== "RETURNED");
  const next = forward[0];
  const message = whatsappStatusMessage(order, businessName, origin);

  return (
    <div className="space-y-3">
      {state?.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
      {state?.ok && (
        <div className="flex flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 sm:flex-row sm:items-center">
          <span className="flex-1">
            <Check size={16} className="mr-1 inline" /> Status updated to <b>{STATUS_META[state.status]?.label}</b>. Let the customer know:
          </span>
          <a href={waLink(order.phone, message)} target="_blank" rel="noreferrer" className="btn btn-whatsapp btn-sm">
            <MessageCircle size={14} /> Send WhatsApp update
          </a>
        </div>
      )}

      <form action={formAction} className="space-y-3">
        {allowed.length > 0 && (
          <input name="note" className="input" placeholder="Optional note (e.g. courier tracking no.)" maxLength={300} />
        )}
        <div className="flex flex-wrap gap-2">
          {next && (
            <SubmitButton className="btn btn-brand flex-1 sm:flex-none" name="status" value={next} pendingText="Updating…">
              {next === "CONFIRMED" ? <Check size={16} /> : <ArrowRight size={16} />}
              {next === "CONFIRMED" ? "Confirm order" : `Mark as ${STATUS_META[next].label}`}
            </SubmitButton>
          )}
          {allowed.includes("RETURNED") && (
            <ConfirmButton name="status" value="RETURNED" className="btn btn-outline"
              message="Mark this order as returned? The stock will be added back to inventory.">
              <RotateCcw size={16} /> Returned
            </ConfirmButton>
          )}
          {allowed.includes("CANCELLED") && (
            <ConfirmButton name="status" value="CANCELLED" className="btn btn-outline text-rose-600"
              message={order.stock_deducted ? "Cancel this order? The stock will be added back to inventory." : "Cancel this order?"}>
              <X size={16} /> Cancel order
            </ConfirmButton>
          )}
          <a href={waLink(order.phone, message)} target="_blank" rel="noreferrer" className="btn btn-whatsapp sm:ml-auto">
            <MessageCircle size={16} /> WhatsApp customer
          </a>
        </div>
        {next === "CONFIRMED" && (
          <p className="text-xs text-slate-500">Confirming deducts stock for each size/colour and generates the invoice automatically.</p>
        )}
      </form>
    </div>
  );
}
