"use client";

import { useActionState, useState } from "react";
import { Building2, Phone, MessageCircle, Upload, Send, CheckCircle2 } from "lucide-react";
import SubmitButton from "@/components/SubmitButton";
import { formatMoney, waLink } from "@/lib/utils";

export default function SubscriptionForm({ business, settings, sub, action }) {
  const [state, formAction] = useActionState(action, null);
  const [months, setMonths] = useState(1);
  const [slipName, setSlipName] = useState("");

  const monthlyPrice = Number(settings?.monthly_price || 0);
  const total = monthlyPrice * months;
  const hasBank = !!(settings?.bank_name && settings?.bank_account_no);
  const waTarget = settings?.contact_whatsapp || settings?.contact_phone;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Platform Bank & Contact Details */}
      <div className="card space-y-5 p-5">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Building2 size={18} className="text-indigo-600" /> Bank & Contact Details
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Transfer the subscription fee to the account below, then submit your payment request.
          </p>
        </div>

        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm space-y-1.5">
          {hasBank ? (
            <>
              <p>Bank: <b>{settings.bank_name}</b>{settings.bank_branch ? ` (${settings.bank_branch})` : ""}</p>
              {settings.bank_account_name && <p>Account Name: <b>{settings.bank_account_name}</b></p>}
              <p>Account Number: <b className="font-mono text-base">{settings.bank_account_no}</b></p>
              <p className="pt-1 text-indigo-900">
                Monthly Fee: <b>{formatMoney(monthlyPrice)} / month</b>
              </p>
              {settings.note && <p className="pt-1 text-xs text-indigo-800">{settings.note}</p>}
            </>
          ) : (
            <p className="text-amber-800">
              Bank details have not been configured yet. Please contact the platform admin below.
            </p>
          )}
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-semibold text-slate-700">Need help or want faster activation?</p>
          <div className="flex flex-wrap gap-2">
            {settings?.contact_phone && (
              <a href={`tel:${settings.contact_phone}`} className="btn btn-outline btn-sm">
                <Phone size={14} /> {settings.contact_phone}
              </a>
            )}
            {waTarget && (
              <a
                href={waLink(
                  waTarget,
                  `Hi! I am ${business.name} (${business.email}). I want to activate/renew my StockMate subscription.`
                )}
                target="_blank"
                rel="noreferrer"
                className="btn btn-whatsapp btn-sm"
              >
                <MessageCircle size={14} /> WhatsApp Admin
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Payment Request Form */}
      <form action={formAction} className="card space-y-4 p-5">
        <h2 className="text-lg font-bold">
          {sub.active ? "Renew / Extend Subscription" : "Request Activation"}
        </h2>

        <div>
          <label className="label" htmlFor="months">Select Duration</label>
          <select
            id="months"
            name="months"
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
            className="input"
          >
            <option value={1}>1 Month — {formatMoney(monthlyPrice * 1)}</option>
            <option value={3}>3 Months — {formatMoney(monthlyPrice * 3)}</option>
            <option value={6}>6 Months — {formatMoney(monthlyPrice * 6)}</option>
            <option value={12}>12 Months — {formatMoney(monthlyPrice * 12)}</option>
          </select>
          <p className="mt-1 text-xs text-slate-500">
            Total payable: <b>{formatMoney(total)}</b> (Admin will confirm the final valid months upon approval)
          </p>
        </div>

        <div>
          <label className="label" htmlFor="reference">Bank Reference / Transaction ID</label>
          <input
            className="input"
            id="reference"
            name="reference"
            placeholder="e.g. FT26123456 or Bank Branch Deposit"
          />
        </div>

        <div>
          <label className="label" htmlFor="slip">Payment Slip (Screenshot or PDF)</label>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm font-medium text-slate-700 hover:bg-slate-100">
            <Upload size={18} />
            <span>{slipName || "Upload payment slip"}</span>
            <input
              id="slip"
              name="slip"
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              className="sr-only"
              onChange={(e) => setSlipName(e.target.files?.[0]?.name || "")}
            />
          </label>
        </div>

        <div>
          <label className="label" htmlFor="note">Note (optional)</label>
          <input className="input" id="note" name="note" placeholder="Any note for the admin" />
        </div>

        {state?.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
        {state?.ok && (
          <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            <CheckCircle2 size={16} className="shrink-0" /> {state.ok}
          </p>
        )}

        <SubmitButton className="btn btn-primary w-full py-3" pendingText="Sending request…">
          <Send size={16} /> Send Payment Request
        </SubmitButton>
      </form>
    </div>
  );
}
