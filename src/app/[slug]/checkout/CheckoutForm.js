"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banknote, Building2, Upload, ShoppingBag, ArrowLeft, Shirt } from "lucide-react";
import { useCart } from "../StoreContext";
import SubmitButton from "@/components/SubmitButton";
import { formatMoney, fileUrl } from "@/lib/utils";

export default function CheckoutForm({ business, action }) {
  const router = useRouter();
  const { items, subtotal, clearCart } = useCart();
  const [state, formAction] = useActionState(action, null);
  const [method, setMethod] = useState("COD");
  const [slipName, setSlipName] = useState("");

  const hasBank = !!(business.bank_name && business.bank_account_no);
  const deliveryFee = Number(business.delivery_fee || 0);
  const total = subtotal + deliveryFee;

  useEffect(() => {
    if (state?.ok && state.code) {
      clearCart();
      router.push(`/track/${state.code}?placed=1`);
    }
  }, [state, clearCart, router]);

  if (items.length === 0 && !state?.ok) {
    return (
      <div className="card mx-auto max-w-md space-y-4 p-10 text-center">
        <ShoppingBag size={40} className="mx-auto text-slate-300" />
        <h1 className="text-xl font-bold">Your bag is empty</h1>
        <p className="text-sm text-slate-500">Add a T-shirt design before checking out.</p>
        <Link href={`/${business.slug}`} className="btn btn-primary">
          Browse designs
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link href={`/${business.slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft size={16} /> Continue shopping
      </Link>
      <h1 className="text-2xl font-bold">Checkout</h1>

      <form action={formAction} className="grid gap-6 lg:grid-cols-3">
        <input type="hidden" name="items" value={JSON.stringify(items.map((i) => ({ variantId: i.variantId, qty: i.qty })))} />

        <div className="space-y-6 lg:col-span-2">
          <section className="card space-y-4 p-5">
            <h2 className="font-semibold">Delivery details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="customer_name">Full name</label>
                <input className="input" id="customer_name" name="customer_name" placeholder="Kasun Perera" required />
              </div>
              <div>
                <label className="label" htmlFor="phone">Phone / WhatsApp number</label>
                <input className="input" id="phone" name="phone" type="tel" placeholder="077 123 4567" required />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="address">Delivery address</label>
              <textarea className="input min-h-20" id="address" name="address" placeholder="House No, Street, Area" required />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="city">City / District</label>
                <input className="input" id="city" name="city" placeholder="Colombo / Kandy / Galle" />
              </div>
              <div>
                <label className="label" htmlFor="note">Order note (optional)</label>
                <input className="input" id="note" name="note" placeholder="Landmark or delivery time" />
              </div>
            </div>
          </section>

          <section className="card space-y-4 p-5">
            <h2 className="font-semibold">Payment method</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                  method === "COD" ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <input type="radio" name="payment_method" value="COD" checked={method === "COD"} onChange={() => setMethod("COD")} className="mt-1" />
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-bold"><Banknote size={16} /> Cash on Delivery</p>
                  <p className="mt-0.5 text-xs text-slate-500">Pay cash when your parcel arrives.</p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                  method === "BANK" ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <input type="radio" name="payment_method" value="BANK" checked={method === "BANK"} onChange={() => setMethod("BANK")} className="mt-1" />
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-bold"><Building2 size={16} /> Bank Transfer</p>
                  <p className="mt-0.5 text-xs text-slate-500">Transfer & upload your payment slip.</p>
                </div>
              </label>
            </div>

            {method === "BANK" && (
              <div className="space-y-4 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 text-sm">
                {hasBank ? (
                  <div className="space-y-1">
                    <p className="font-semibold text-indigo-950">Transfer {formatMoney(total)} to:</p>
                    <p>Bank: <b>{business.bank_name}</b>{business.bank_branch ? ` (${business.bank_branch})` : ""}</p>
                    {business.bank_account_name && <p>Account Name: <b>{business.bank_account_name}</b></p>}
                    <p>Account No: <b className="font-mono">{business.bank_account_no}</b></p>
                  </div>
                ) : (
                  <p className="text-xs text-amber-800">Please contact {business.name} on {business.phone || "WhatsApp"} for bank account details, then upload your slip below.</p>
                )}

                <div>
                  <label className="label" htmlFor="payment_slip">Upload payment slip (image or PDF)</label>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-indigo-300 bg-white px-4 py-4 text-sm font-medium text-indigo-700 hover:bg-indigo-50">
                    <Upload size={18} />
                    <span>{slipName || "Choose screenshot / receipt"}</span>
                    <input
                      id="payment_slip"
                      name="payment_slip"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,application/pdf"
                      className="sr-only"
                      required={method === "BANK"}
                      onChange={(e) => setSlipName(e.target.files?.[0]?.name || "")}
                    />
                  </label>
                </div>
              </div>
            )}
          </section>
        </div>

        <div>
          <div className="card space-y-4 p-5 lg:sticky lg:top-20">
            <h2 className="font-semibold">Order summary</h2>
            <ul className="divide-y divide-slate-100">
              {items.map((it) => (
                <li key={it.variantId} className="flex items-center gap-3 py-2.5 text-sm">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    {it.image ? <img src={fileUrl(it.image)} alt="" className="h-full w-full object-cover" /> : <Shirt className="m-auto mt-3 text-slate-300" size={20} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{it.name}</p>
                    <p className="text-xs text-slate-500">{it.size} · {it.color} × {it.qty}</p>
                  </div>
                  <span className="font-semibold">{formatMoney(it.price * it.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-slate-100 pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatMoney(subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Delivery fee</dt><dd>{formatMoney(deliveryFee)}</dd></div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold"><dt>Total</dt><dd>{formatMoney(total)}</dd></div>
            </dl>

            {state?.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
            <SubmitButton className="btn btn-primary w-full py-3.5 text-base" pendingText="Placing order…">
              Place order
            </SubmitButton>
            <p className="text-center text-xs text-slate-400">Your order will be reviewed and confirmed by {business.name}.</p>
          </div>
        </div>
      </form>
    </div>
  );
}
