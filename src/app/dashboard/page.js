import Link from "next/link";
import {
  ShoppingBag, Clock, CheckCircle2, Wallet, TrendingUp, AlertTriangle, PackageX, ArrowRight, Truck, XCircle, Sparkles,
} from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { db, plainAll } from "@/lib/db";
import { formatMoney, formatDate, LOW_STOCK_THRESHOLD, REVENUE_STATUSES } from "@/lib/utils";
import StatusBadge, { PaymentBadge } from "@/components/StatusBadge";
import StoreLink from "@/components/StoreLink";

export const metadata = { title: "Dashboard" };

const REV = REVENUE_STATUSES.map((s) => `'${s}'`).join(",");

function Stat({ icon: Icon, label, value, sub, tone = "slate" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700",
    amber: "bg-amber-100 text-amber-700",
    emerald: "bg-emerald-100 text-emerald-700",
    indigo: "bg-indigo-100 text-indigo-700",
    cyan: "bg-cyan-100 text-cyan-700",
    rose: "bg-rose-100 text-rose-700",
  };
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${tones[tone]}`}><Icon size={16} /></span>
      </div>
      <p className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

export default async function DashboardPage({ searchParams }) {
  const business = await requireBusiness();
  const sp = await searchParams;
  const bid = business.id;

  const counts = db
    .prepare(
      `SELECT
        COUNT(*) AS total,
        SUM(status = 'PENDING') AS pending,
        SUM(status IN ('CONFIRMED','PACKING','DISPATCHED')) AS processing,
        SUM(status = 'DELIVERED') AS delivered,
        SUM(status IN ('CANCELLED','RETURNED')) AS cancelled,
        COALESCE(SUM(CASE WHEN status IN (${REV}) THEN total END), 0) AS revenue,
        COALESCE(SUM(CASE WHEN status IN (${REV}) THEN subtotal - cost_total END), 0) AS profit,
        COALESCE(SUM(CASE WHEN status = 'DELIVERED' THEN total END), 0) AS delivered_revenue,
        COALESCE(SUM(CASE WHEN status = 'DELIVERED' THEN subtotal - cost_total END), 0) AS delivered_profit
       FROM orders WHERE business_id = ?`
    )
    .get(bid);

  const lowStock = plainAll(
    db
      .prepare(
        `SELECT v.id, v.size, v.color, v.color_hex, v.stock, p.id AS product_id, p.name
         FROM variants v JOIN products p ON p.id = v.product_id
         WHERE p.business_id = ? AND p.deleted = 0 AND p.made_to_order = 0 AND v.stock < ?
         ORDER BY v.stock ASC, p.name LIMIT 30`
      )
      .all(bid, LOW_STOCK_THRESHOLD)
  );

  const inventory = db
    .prepare(
      `SELECT COUNT(DISTINCT p.id) AS products, COALESCE(SUM(v.stock),0) AS units, COALESCE(SUM(v.stock * p.cost_price),0) AS value
       FROM products p LEFT JOIN variants v ON v.product_id = p.id WHERE p.business_id = ? AND p.deleted = 0`
    )
    .get(bid);

  // Revenue for the last 7 days (Sri Lanka time)
  const daily = plainAll(
    db
      .prepare(
        `SELECT date(created_at, '+330 minutes') AS d, SUM(total) AS revenue, COUNT(*) AS orders
         FROM orders WHERE business_id = ? AND status IN (${REV}) AND created_at >= datetime('now', '-8 days')
         GROUP BY d`
      )
      .all(bid)
  );
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(Date.now() + 330 * 60000 - i * 86400000);
    const key = dt.toISOString().slice(0, 10);
    const row = daily.find((r) => r.d === key);
    days.push({ key, label: dt.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }), revenue: row?.revenue || 0, orders: row?.orders || 0 });
  }
  const maxRev = Math.max(1, ...days.map((d) => d.revenue));

  const topProducts = plainAll(
    db
      .prepare(
        `SELECT oi.product_name AS name, SUM(oi.qty) AS qty, SUM(oi.qty * (oi.unit_price - oi.unit_cost)) AS profit
         FROM order_items oi JOIN orders o ON o.id = oi.order_id
         WHERE o.business_id = ? AND o.status IN (${REV})
         GROUP BY oi.product_name ORDER BY qty DESC LIMIT 5`
      )
      .all(bid)
  );

  const recent = plainAll(
    db.prepare("SELECT * FROM orders WHERE business_id = ? ORDER BY id DESC LIMIT 6").all(bid)
  );

  const profileIncomplete = !business.logo || !business.address || !business.bank_account_no;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Hello, {business.name} 👋</h1>
          <p className="text-sm text-slate-500">Here is how your business is doing.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/products/new" className="btn btn-primary">+ Add design</Link>
          <Link href="/dashboard/orders?status=PENDING" className="btn btn-outline">Pending orders</Link>
        </div>
      </div>

      {(sp?.welcome || profileIncomplete) && (
        <div className="card flex flex-col gap-3 border-indigo-200 bg-gradient-to-r from-indigo-50 to-cyan-50 p-4 sm:flex-row sm:items-center">
          <Sparkles className="shrink-0 text-indigo-600" />
          <div className="flex-1 text-sm">
            <p className="font-semibold text-slate-900">{sp?.welcome ? "Your store is live!" : "Complete your business profile"}</p>
            <p className="text-slate-600">
              Add your logo, address and bank details – they appear on invoices, shipping labels and the bank-transfer checkout.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StoreLink slug={business.slug} compact />
            <Link href="/dashboard/settings" className="btn btn-brand btn-sm">Edit profile</Link>
          </div>
        </div>
      )}

      {lowStock.length > 0 && (
        <div className="card border-amber-300 bg-amber-50 p-4">
          <div className="mb-3 flex items-center gap-2 font-semibold text-amber-900">
            <AlertTriangle size={18} /> Low Stock Alert – {lowStock.length} variant{lowStock.length > 1 ? "s" : ""} below {LOW_STOCK_THRESHOLD} pcs
          </div>
          <div className="flex flex-wrap gap-2">
            {lowStock.map((v) => (
              <Link
                key={v.id}
                href={`/dashboard/products/${v.product_id}`}
                className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                  v.stock <= 0 ? "border-rose-300 bg-rose-100 text-rose-800" : "border-amber-300 bg-white text-amber-900"
                }`}
              >
                <span className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ background: v.color_hex }} />
                {v.name} · {v.size} · {v.color}
                <span className="font-bold">{v.stock <= 0 ? "OUT" : `${v.stock} left`}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat icon={ShoppingBag} label="Total orders" value={counts.total || 0} sub={`${counts.processing || 0} in progress`} />
        <Stat icon={Clock} label="Pending orders" value={counts.pending || 0} sub="Waiting for confirmation" tone="amber" />
        <Stat icon={CheckCircle2} label="Completed / Delivered" value={counts.delivered || 0} sub={`${counts.cancelled || 0} cancelled / returned`} tone="emerald" />
        <Stat icon={Truck} label="Stock on hand" value={`${inventory.units} pcs`} sub={`${inventory.products} designs · cost ${formatMoney(inventory.value)}`} tone="cyan" />
        <div className="col-span-2">
          <Stat icon={Wallet} label="Total revenue (excl. cancelled & returned)" value={formatMoney(counts.revenue)} sub={`Delivered & collected: ${formatMoney(counts.delivered_revenue)} · incl. delivery fees`} tone="indigo" />
        </div>
        <div className="col-span-2">
          <Stat icon={TrendingUp} label="Estimated net profit" value={formatMoney(counts.profit)} sub={`Selling price − cost price · delivered only: ${formatMoney(counts.delivered_profit)}`} tone="emerald" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="font-semibold">Revenue – last 7 days</h2>
          <div className="mt-6 flex h-44 items-end gap-2 sm:gap-4">
            {days.map((d) => (
              <div key={d.key} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-[10px] font-medium text-slate-500 sm:text-xs">{d.revenue ? Math.round(d.revenue / 1000) + "k" : ""}</span>
                <div className="flex w-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-lg bg-gradient-to-t from-indigo-600 to-indigo-400"
                    style={{ height: `${Math.max(2, (d.revenue / maxRev) * 100)}%`, opacity: d.revenue ? 1 : 0.25 }}
                    title={`${formatMoney(d.revenue)} · ${d.orders} orders`}
                  />
                </div>
                <span className="text-xs text-slate-500">{d.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <h2 className="font-semibold">Best sellers</h2>
          {topProducts.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">No confirmed sales yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {topProducts.map((p) => (
                <li key={p.name} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="truncate pr-2 font-medium">{p.name}</span>
                  <span className="shrink-0 text-right text-xs text-slate-500">
                    <b className="text-slate-900">{p.qty} pcs</b>
                    <br />
                    {formatMoney(p.profit)} profit
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <h2 className="font-semibold">Recent orders</h2>
          <Link href="/dashboard/orders" className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        {recent.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-10 text-center text-sm text-slate-400">
            <PackageX size={32} />
            No orders yet. Share your storefront link to start selling!
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((o) => (
              <li key={o.id}>
                <Link href={`/dashboard/orders/${o.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{o.customer_name}</p>
                    <p className="text-xs text-slate-400">{o.code} · {formatDate(o.created_at)}</p>
                  </div>
                  <div className="hidden sm:block"><PaymentBadge order={o} /></div>
                  <StatusBadge status={o.status} />
                  <span className="w-28 text-right text-sm font-semibold">{formatMoney(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      {counts.cancelled > 0 && (
        <p className="flex items-center gap-1 text-xs text-slate-400"><XCircle size={12} /> Cancelled and returned orders are excluded from revenue and profit; their stock was returned to inventory automatically.</p>
      )}
    </div>
  );
}
