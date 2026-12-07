import { AlertTriangle, CheckCircle2, Clock, Lock } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { db, plainAll } from "@/lib/db";
import { getPlatformSettings, getSubscriptionInfo } from "@/lib/subscription";
import { formatDate, formatMoney } from "@/lib/utils";
import SubscriptionForm from "./SubscriptionForm";
import { requestSubscriptionAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Subscription" };

export default async function SubscriptionPage({ searchParams }) {
  const business = await requireBusiness();
  const sp = await searchParams;
  const sub = getSubscriptionInfo(business);
  const settings = getPlatformSettings();

  const history = plainAll(
    db.prepare("SELECT * FROM subscription_requests WHERE business_id = ? ORDER BY id DESC LIMIT 10").all(business.id)
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Subscription & Plan</h1>
        <p className="text-sm text-slate-500">Activate your account to add T-shirt designs and manage your storefront.</p>
      </div>

      {sp?.gate && !sub.active && (
        <div className="card flex items-start gap-3 border-amber-300 bg-amber-50 p-4 text-amber-950">
          <Lock size={20} className="mt-0.5 shrink-0 text-amber-700" />
          <div className="text-sm">
            <p className="font-bold">Subscription required to add products</p>
            <p>You can update your Business Profile freely, but adding products requires an active subscription. Please pay to the bank details below and send a request.</p>
          </div>
        </div>
      )}

      {/* Current Status Card */}
      <div className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          {sub.active ? (
            <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" />
          ) : sub.status === "PENDING" ? (
            <Clock className="mt-0.5 shrink-0 text-amber-600" />
          ) : (
            <AlertTriangle className="mt-0.5 shrink-0 text-rose-600" />
          )}
          <div>
            <p className="font-bold">
              Status:{" "}
              <span className={sub.active ? "text-emerald-700" : sub.status === "PENDING" ? "text-amber-700" : "text-rose-700"}>
                {sub.status}
              </span>
            </p>
            {sub.active && sub.expiresAt && (
              <p className="text-sm text-slate-600">
                Valid until <b>{formatDate(sub.expiresAt, false)}</b> ({sub.daysLeft} day{sub.daysLeft === 1 ? "" : "s"} remaining)
              </p>
            )}
            {sub.status === "PENDING" && (
              <p className="text-sm text-slate-600">Your payment request is waiting for admin confirmation.</p>
            )}
            {(sub.status === "NONE" || sub.status === "EXPIRED") && (
              <p className="text-sm text-slate-600">
                {sub.status === "EXPIRED" ? "Your subscription has expired." : "You do not have an active subscription yet."}
              </p>
            )}
          </div>
        </div>
      </div>

      <SubscriptionForm
        business={business}
        settings={settings}
        sub={sub}
        action={requestSubscriptionAction}
      />

      {history.length > 0 && (
        <div className="card overflow-hidden">
          <h2 className="border-b border-slate-100 px-5 py-3 font-semibold">Payment Request History</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {history.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                <div>
                  <p className="font-medium">
                    {r.months_requested} month(s) · {formatMoney(r.amount)}
                    {r.months_approved ? ` (Approved: ${r.months_approved} mo)` : ""}
                  </p>
                  <p className="text-xs text-slate-400">
                    {formatDate(r.created_at)} {r.reference ? `· Ref: ${r.reference}` : ""}
                  </p>
                </div>
                <span
                  className={`badge ${
                    r.status === "APPROVED"
                      ? "bg-emerald-100 text-emerald-800 ring-emerald-200"
                      : r.status === "REJECTED"
                      ? "bg-rose-100 text-rose-800 ring-rose-200"
                      : "bg-amber-100 text-amber-800 ring-amber-200"
                  }`}
                >
                  {r.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
