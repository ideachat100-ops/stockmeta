import { ShieldCheck, LogOut, Check, X, Clock, AlertTriangle, ExternalLink, Receipt, Users, Trash2 } from "lucide-react";
import ConfirmButton from "@/components/ConfirmButton";
import { requireAdmin } from "@/lib/auth";
import { queryAll } from "@/lib/db";
import { getPlatformSettings, getSubscriptionInfo, syncSubscriptionExpiry, ADMIN_EMAIL } from "@/lib/subscription";
import { formatDate, formatMoney, fileUrl } from "@/lib/utils";
import { adminLogoutAction } from "./login/actions";
import AdminSettingsForm from "./AdminSettingsForm";
import {
  savePlatformSettingsAction,
  approveSubscriptionAction,
  rejectSubscriptionAction,
  grantBusinessMonthsAction,
  cancelBusinessSubscriptionAction,
  deleteBusinessAction,
} from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Platform Admin" };

function SubBadge({ status }) {
  const map = {
    ACTIVE: "bg-emerald-100 text-emerald-800 ring-emerald-200",
    PENDING: "bg-amber-100 text-amber-800 ring-amber-200",
    EXPIRED: "bg-rose-100 text-rose-800 ring-rose-200",
    NONE: "bg-slate-100 text-slate-600 ring-slate-200",
  };
  return <span className={`badge ${map[status] || map.NONE}`}>{status}</span>;
}

export default async function AdminPage() {
  const admin = await requireAdmin();
  const settings = await getPlatformSettings();

  const rawBusinesses = await queryAll("SELECT * FROM businesses ORDER BY id DESC");
  const businesses = await Promise.all(
    rawBusinesses.map(async (b) => {
      const synced = await syncSubscriptionExpiry(b);
      return { ...synced, sub: getSubscriptionInfo(synced) };
    })
  );

  const pendingRequests = await queryAll(
    `SELECT r.*, b.name AS business_name, b.email AS business_email, b.phone AS business_phone, b.slug AS business_slug
     FROM subscription_requests r
     JOIN businesses b ON b.id = r.business_id
     WHERE r.status = 'PENDING'
     ORDER BY r.id DESC`
  );

  const activeCount = businesses.filter((b) => b.sub.active).length;
  const expiringCount = businesses.filter((b) => b.sub.expiringSoon).length;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-900 text-white">
              <ShieldCheck size={20} />
            </span>
            <div>
              <p className="text-sm font-extrabold">Business Management System</p>
              <p className="text-xs text-slate-500">{admin.email}</p>
            </div>
          </div>
          <form action={adminLogoutAction}>
            <button className="btn btn-outline btn-sm text-rose-600">
              <LogOut size={14} /> Log out
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="card p-4">
            <p className="text-xs text-slate-500">Total Businesses</p>
            <p className="mt-1 flex items-center gap-2 text-2xl font-bold"><Users size={18} className="text-slate-400" /> {businesses.length}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-500">Active Subscriptions</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{activeCount}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-500">Pending Requests</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{pendingRequests.length}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-500">Expiring Within 7 Days</p>
            <p className="mt-1 text-2xl font-bold text-rose-600">{expiringCount}</p>
          </div>
        </div>

        {/* Pending Payment Requests */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 bg-amber-50/60 px-5 py-3.5">
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <Clock size={18} className="text-amber-600" /> Pending Subscription Requests ({pendingRequests.length})
            </h2>
          </div>

          {pendingRequests.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">No pending payment requests right now.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {pendingRequests.map((r) => (
                <li key={r.id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold">{r.business_name}</span>
                      <span className="text-xs text-slate-500">{r.business_email}</span>
                      {r.business_phone && <span className="text-xs text-slate-500">· {r.business_phone}</span>}
                    </div>
                    <p className="text-sm text-slate-700">
                      Requested: <b>{r.months_requested} month(s)</b> · Amount: <b>{formatMoney(r.amount)}</b>
                    </p>
                    {(r.reference || r.note) && (
                      <p className="text-xs text-slate-600">
                        {r.reference && <>Ref: <b className="font-mono">{r.reference}</b> · </>}
                        {r.note}
                      </p>
                    )}
                    <p className="text-xs text-slate-400">Submitted {formatDate(r.created_at)}</p>
                    {r.slip && (
                      <a
                        href={fileUrl(r.slip)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        <Receipt size={13} /> View Payment Slip <ExternalLink size={12} />
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <form action={approveSubscriptionAction} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="requestId" value={r.id} />
                      <label className="text-xs font-medium text-slate-600">Valid for:</label>
                      <select name="months" defaultValue={r.months_requested || 1} className="input w-32 py-1.5 text-xs">
                        <option value={1}>1 Month</option>
                        <option value={2}>2 Months</option>
                        <option value={3}>3 Months</option>
                        <option value={6}>6 Months</option>
                        <option value={12}>12 Months</option>
                      </select>
                      <button type="submit" className="btn btn-sm bg-emerald-600 text-white hover:bg-emerald-700">
                        <Check size={14} /> Confirm & Activate
                      </button>
                    </form>

                    <form action={rejectSubscriptionAction}>
                      <input type="hidden" name="requestId" value={r.id} />
                      <button type="submit" className="btn btn-outline btn-sm text-rose-600">
                        <X size={14} /> Reject
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Platform Bank & Contact Settings */}
        <AdminSettingsForm settings={settings} action={savePlatformSettingsAction} />

        {/* All Businesses */}
        <section className="card overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-3.5">
            <h2 className="font-bold">Registered Businesses ({businesses.length})</h2>
          </div>
          {businesses.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">No businesses registered yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium">Business</th>
                    <th className="px-4 py-2.5 text-left font-medium">Status</th>
                    <th className="px-4 py-2.5 text-left font-medium">Expires</th>
                    <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {businesses.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{b.name}</p>
                        <p className="text-xs text-slate-500">{b.email} {b.phone ? `· ${b.phone}` : ""}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <SubBadge status={b.sub.status} />
                          {b.sub.expiringSoon && (
                            <span className="badge bg-amber-50 text-amber-800 ring-amber-200">
                              <AlertTriangle size={11} /> {b.sub.daysLeft}d left
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {b.sub.expiresAt ? (
                          <>
                            {formatDate(b.sub.expiresAt, false)}
                            {b.sub.active && <span className="block text-emerald-700">{b.sub.daysLeft} day(s) left</span>}
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <form action={grantBusinessMonthsAction} className="flex items-center gap-1">
                            <input type="hidden" name="businessId" value={b.id} />
                            <select name="months" defaultValue={1} className="input w-24 py-1 text-xs">
                              <option value={1}>+1 mo</option>
                              <option value={3}>+3 mo</option>
                              <option value={6}>+6 mo</option>
                              <option value={12}>+12 mo</option>
                            </select>
                            <button type="submit" className="btn btn-outline btn-sm">Activate</button>
                          </form>
                          {b.sub.active && (
                            <form action={cancelBusinessSubscriptionAction}>
                              <input type="hidden" name="businessId" value={b.id} />
                              <button type="submit" className="btn btn-outline btn-sm text-amber-700">Cancel</button>
                            </form>
                          )}
                          <form action={deleteBusinessAction}>
                            <input type="hidden" name="businessId" value={b.id} />
                            <ConfirmButton
                              message={`Are you sure you want to permanently delete "${b.name}" (${b.email})? All its products, orders, and data will be removed.`}
                              className="btn btn-danger btn-sm"
                            >
                              <Trash2 size={13} /> Delete
                            </ConfirmButton>
                          </form>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
