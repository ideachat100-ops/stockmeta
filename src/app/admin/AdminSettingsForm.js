"use client";

import { useActionState } from "react";
import SubmitButton from "@/components/SubmitButton";

export default function AdminSettingsForm({ settings, action }) {
  const [state, formAction] = useActionState(action, null);

  return (
    <form action={formAction} className="card space-y-4 p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Platform Bank & Contact Details</h2>
          <p className="text-xs text-slate-500">Shown to business owners when they subscribe or renew.</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="bank_name">Bank Name</label>
          <input className="input" id="bank_name" name="bank_name" defaultValue={settings?.bank_name} placeholder="e.g. Commercial Bank" required />
        </div>
        <div>
          <label className="label" htmlFor="bank_branch">Branch</label>
          <input className="input" id="bank_branch" name="bank_branch" defaultValue={settings?.bank_branch} placeholder="e.g. Colombo" />
        </div>
        <div>
          <label className="label" htmlFor="bank_account_name">Account Holder Name</label>
          <input className="input" id="bank_account_name" name="bank_account_name" defaultValue={settings?.bank_account_name} required />
        </div>
        <div>
          <label className="label" htmlFor="bank_account_no">Account Number</label>
          <input className="input font-mono" id="bank_account_no" name="bank_account_no" defaultValue={settings?.bank_account_no} required />
        </div>
        <div>
          <label className="label" htmlFor="contact_phone">Contact Phone</label>
          <input className="input" id="contact_phone" name="contact_phone" type="tel" defaultValue={settings?.contact_phone} placeholder="07X XXX XXXX" required />
        </div>
        <div>
          <label className="label" htmlFor="contact_whatsapp">WhatsApp Number</label>
          <input className="input" id="contact_whatsapp" name="contact_whatsapp" type="tel" defaultValue={settings?.contact_whatsapp} placeholder="07X XXX XXXX" />
        </div>
        <div>
          <label className="label" htmlFor="monthly_price">Monthly Subscription Fee (Rs.)</label>
          <input className="input" id="monthly_price" name="monthly_price" type="number" min={0} step="0.01" defaultValue={settings?.monthly_price ?? 1500} required />
        </div>
        <div>
          <label className="label" htmlFor="note">Payment Note (optional)</label>
          <input className="input" id="note" name="note" defaultValue={settings?.note} placeholder="e.g. Send your business name as reference" />
        </div>
      </div>

      <div className="flex items-center gap-3 pt-1">
        <SubmitButton pendingText="Saving…">Save Bank & Contact Details</SubmitButton>
        {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
        {state?.ok && <p className="text-sm text-emerald-700">{state.ok}</p>}
      </div>
    </form>
  );
}
