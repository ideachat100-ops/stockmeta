"use client";

import { useActionState, useEffect, useState } from "react";
import { Upload, Shirt, QrCode, Download, Smartphone, ExternalLink } from "lucide-react";
import QRCode from "qrcode";
import SubmitButton from "@/components/SubmitButton";
import StoreLink from "@/components/StoreLink";
import { fileUrl, slugify } from "@/lib/utils";
import { CATEGORIES } from "@/lib/categories";

function Field({ label, name, hint, ...props }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input className="input" id={name} name={name} {...props} />
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export default function SettingsForm({ business, action, passwordAction }) {
  const [state, formAction] = useActionState(action, null);
  const [pwState, pwAction] = useActionState(passwordAction, null);
  const [slug, setSlug] = useState(business.slug);
  const [preview, setPreview] = useState(business.logo ? fileUrl(business.logo) : null);
  const [origin, setOrigin] = useState("");
  const [qrUrl, setQrUrl] = useState("");
  useEffect(() => {
    const orig = window.location.origin;
    setOrigin(orig);
    QRCode.toDataURL(`${orig}/install`, {
      width: 240,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <form action={formAction} className="space-y-6">
        <section className="card space-y-4 p-5">
          <h2 className="font-semibold">Brand</h2>
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
              {preview ? <img src={preview} alt="Logo" className="h-full w-full object-cover" /> : <Shirt className="m-auto mt-6 text-slate-300" size={30} />}
            </div>
            <div className="space-y-2">
              <label className="btn btn-outline btn-sm cursor-pointer">
                <Upload size={14} /> Upload logo
                <input type="file" name="logo" accept="image/png,image/jpeg,image/webp" className="sr-only"
                  onChange={(e) => e.target.files[0] && setPreview(URL.createObjectURL(e.target.files[0]))} />
              </label>
              {business.logo && (
                <label className="flex items-center gap-2 text-xs text-slate-500">
                  <input type="checkbox" name="removeLogo" /> Remove logo
                </label>
              )}
              <p className="text-xs text-slate-400">Square image, max 3MB. Shown on your store, invoices & labels.</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Business name" name="name" defaultValue={business.name} required />
            <Field label="Tagline (optional)" name="tagline" defaultValue={business.tagline} placeholder="Premium quality products" />
          </div>
          <div>
            <label className="label" htmlFor="category">Business category</label>
            <select id="category" name="category" defaultValue={business.category || "clothing"} className="input">
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.si})</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-400">Product variant options & storefront labels adapt to your selected category.</p>
          </div>
          <div>
            <label className="label" htmlFor="slug">Public online store link</label>
            <div className="flex overflow-hidden rounded-xl border border-slate-300 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20">
              <span className="flex items-center bg-slate-50 px-3 text-sm text-slate-500">{origin.replace(/^https?:\/\//, "")}/</span>
              <input id="slug" name="slug" value={slug} onChange={(e) => setSlug(slugify(e.target.value))}
                className="min-w-0 flex-1 px-3 py-2.5 text-sm focus:outline-none" required />
            </div>
            <div className="mt-2">
              <StoreLink slug={slug || business.slug} />
            </div>
          </div>
        </section>

        <section className="card space-y-3 p-5">
          <div>
            <h2 className="font-semibold">Visible Modules (කොටස් On / Off කරන්න)</h2>
            <p className="text-xs text-slate-500">Turn off any section you do not use so your sidebar stays clean.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
              <input
                type="checkbox"
                name="enable_online"
                defaultChecked={business.enable_online !== 0}
                className="mt-0.5 h-4 w-4 rounded accent-slate-900"
              />
              <div className="text-xs">
                <p className="font-bold text-slate-900">Online Stock</p>
                <p className="text-slate-500">Storefront, online orders & delivery</p>
              </div>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
              <input
                type="checkbox"
                name="enable_local"
                defaultChecked={business.enable_local !== 0}
                className="mt-0.5 h-4 w-4 rounded accent-slate-900"
              />
              <div className="text-xs">
                <p className="font-bold text-slate-900">Local Stock</p>
                <p className="text-slate-500">Offline shop, warehouse & counter sales</p>
              </div>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
              <input
                type="checkbox"
                name="enable_projects"
                defaultChecked={business.enable_projects !== 0}
                className="mt-0.5 h-4 w-4 rounded accent-slate-900"
              />
              <div className="text-xs">
                <p className="font-bold text-slate-900">Projects & Ledger</p>
                <p className="text-slate-500">Trips, expenses, bills & project profit</p>
              </div>
            </label>
          </div>
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="font-semibold">Contact & delivery</h2>
          <div>
            <label className="label" htmlFor="address">Business address</label>
            <textarea className="input min-h-20" id="address" name="address" defaultValue={business.address} placeholder="No. 12, Main Street, Colombo 05" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Phone" name="phone" type="tel" defaultValue={business.phone} placeholder="0771234567" />
            <Field label="WhatsApp number" name="whatsapp" type="tel" defaultValue={business.whatsapp} placeholder="0771234567" hint="Customers can message you from the store." />
            <Field label="Delivery fee (Rs.)" name="delivery_fee" type="number" min={0} step="0.01" defaultValue={business.delivery_fee} hint="Added automatically to every order." />
          </div>
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="font-semibold">Bank account (for bank transfers)</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Bank" name="bank_name" defaultValue={business.bank_name} placeholder="Commercial Bank" />
            <Field label="Branch" name="bank_branch" defaultValue={business.bank_branch} placeholder="Kandy" />
            <Field label="Account holder name" name="bank_account_name" defaultValue={business.bank_account_name} />
            <Field label="Account number" name="bank_account_no" defaultValue={business.bank_account_no} />
          </div>
        </section>

        <div className="sticky bottom-20 z-10 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur lg:bottom-4">
          <p className={`flex-1 text-sm ${state?.error ? "text-rose-600" : "text-emerald-700"}`}>{state?.error || state?.ok || ""}</p>
          <SubmitButton pendingText="Saving…">Save profile</SubmitButton>
        </div>
      </form>

      <form action={pwAction} className="card space-y-4 p-5">
        <h2 className="font-semibold">Change password</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Current password" name="current" type="password" autoComplete="current-password" required />
          <Field label="New password" name="next" type="password" minLength={8} autoComplete="new-password" required />
        </div>
        <div className="flex items-center gap-3">
          <SubmitButton className="btn btn-outline" pendingText="Saving…">Update password</SubmitButton>
          <p className={`text-sm ${pwState?.error ? "text-rose-600" : "text-emerald-700"}`}>{pwState?.error || pwState?.ok || ""}</p>
        </div>
      </form>

      {/* Mobile App QR Code */}
      <section className="card flex flex-col items-center gap-5 p-5 sm:flex-row sm:items-start">
        <div className="shrink-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
          {qrUrl ? (
            <img src={qrUrl} alt="Install StockMate App QR Code" className="h-44 w-44 rounded-lg" />
          ) : (
            <div className="grid h-44 w-44 place-items-center text-slate-300">
              <QrCode size={48} />
            </div>
          )}
        </div>
        <div className="flex-1 space-y-3 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Smartphone size={13} /> Mobile App Install QR
          </div>
          <h2 className="text-lg font-bold text-slate-900">Download / Install on Phone</h2>
          <p className="text-sm text-slate-600">
            Scan this QR code with your phone camera to install <b>StockMate</b> as an app on Android or iPhone.
          </p>
          <p className="text-xs text-slate-500">
            දුරකථනයෙන් මෙම QR කේතය Scan කර කෙලින්ම App එක Phone එකට install කරගන්න.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1 sm:justify-start">
            {qrUrl && (
              <a href={qrUrl} download="stockmate-app-qr.png" className="btn btn-outline btn-sm">
                <Download size={14} /> Download QR
              </a>
            )}
            <a href="/install" target="_blank" className="btn btn-primary btn-sm">
              <ExternalLink size={14} /> Open Install Page
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
