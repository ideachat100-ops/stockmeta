import Link from "next/link";
import { LogOut, Shirt, AlertTriangle, Clock, ShieldCheck } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { db } from "@/lib/db";
import { fileUrl, formatDate } from "@/lib/utils";
import { getSubscriptionInfo, isAdmin } from "@/lib/subscription";
import { logoutAction } from "../(auth)/actions";
import { SideNav, BottomNav } from "./DashNav";
import StoreLink from "@/components/StoreLink";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }) {
  const business = await requireBusiness();
  const { c: pendingCount } = db
    .prepare("SELECT COUNT(*) AS c FROM orders WHERE business_id = ? AND status = 'PENDING'")
    .get(business.id);
  const sub = getSubscriptionInfo(business);
  const admin = isAdmin(business);

  const logo = business.logo ? (
    <img src={fileUrl(business.logo)} alt="" className="h-9 w-9 rounded-xl object-cover ring-1 ring-slate-200" />
  ) : (
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-900 text-white"><Shirt size={18} /></span>
  );

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-4 lg:flex">
        <Link href="/dashboard" className="mb-6 flex items-center gap-3 px-2">
          {logo}
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{business.name}</p>
            <p className="text-xs text-slate-400">StockMate</p>
          </div>
        </Link>
        <SideNav pendingCount={pendingCount} />
        <div className="mt-auto space-y-3">
          {admin && (
            <Link href="/admin" className="btn btn-brand btn-sm w-full">
              <ShieldCheck size={15} /> Platform Admin
            </Link>
          )}
          <div>
            <p className="mb-1 px-1 text-xs font-medium text-slate-400">Your storefront</p>
            <StoreLink slug={business.slug} />
          </div>
          <form action={logoutAction}>
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-600">
              <LogOut size={18} /> Log out
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/dashboard" className="flex min-w-0 items-center gap-2">
          {logo}
          <span className="truncate text-sm font-bold">{business.name}</span>
        </Link>
        <div className="flex items-center gap-1">
          <StoreLink slug={business.slug} compact />
          <form action={logoutAction}>
            <button className="btn btn-outline btn-sm" title="Log out"><LogOut size={14} /></button>
          </form>
        </div>
      </header>

      <main className="min-w-0 flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-10 lg:pb-10 lg:pt-8">
        {!admin && sub.expiringSoon && (
          <div className="no-print mx-auto mb-5 flex max-w-7xl flex-col gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-700" />
              <div>
                <p className="font-bold">Subscription expiring soon ({sub.daysLeft} day{sub.daysLeft === 1 ? "" : "s"} left)</p>
                <p className="text-xs text-amber-900">Your plan expires on {formatDate(sub.expiresAt, false)}. Renew now to avoid automatic cancellation.</p>
              </div>
            </div>
            <Link href="/dashboard/subscription" className="btn btn-sm bg-amber-900 text-white hover:bg-amber-800 shrink-0">
              Renew now
            </Link>
          </div>
        )}
        {!admin && sub.status === "EXPIRED" && (
          <div className="no-print mx-auto mb-5 flex max-w-7xl flex-col gap-2 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-950 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-700" />
              <div>
                <p className="font-bold">Your subscription has expired</p>
                <p className="text-xs text-rose-800">Please renew your subscription to continue adding products.</p>
              </div>
            </div>
            <Link href="/dashboard/subscription" className="btn btn-danger btn-sm shrink-0">
              Renew subscription
            </Link>
          </div>
        )}
        {!admin && sub.status === "PENDING" && (
          <div className="no-print mx-auto mb-5 flex max-w-7xl items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
            <span className="flex items-center gap-2"><Clock size={16} className="shrink-0 text-sky-600" /> Your subscription payment request is pending admin confirmation.</span>
            <Link href="/dashboard/subscription" className="text-xs font-semibold underline">Details</Link>
          </div>
        )}
        {children}
      </main>
      <BottomNav pendingCount={pendingCount} />
    </div>
  );
}
