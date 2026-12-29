import Link from "next/link";
import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  Wallet,
  TrendingUp,
  AlertTriangle,
  PackageX,
  ArrowRight,
  Boxes,
  Warehouse,
  FolderKanban,
  XCircle,
} from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { queryOne, queryAll } from "@/lib/db";
import { formatMoney, formatDate, LOW_STOCK_THRESHOLD, REVENUE_STATUSES } from "@/lib/utils";
import StatusBadge, { PaymentBadge } from "@/components/StatusBadge";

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

export default async function DashboardPage() {
  const business = await requireBusiness();
  const bid = business.id;
  const showOnline = business.enable_online !== 0;
  const showLocal = business.enable_local !== 0;
  const showProjects = business.enable_projects !== 0;

  const [
    counts,
    lowStock,
    inventory,
    daily,
    topProducts,
    recent,
    localItems,
    localSales,
    localMovements,
    projectCounts,
    projectEntries,
    recentProjects,
  ] = await Promise.all([
    showOnline
      ? queryOne(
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
           FROM orders WHERE business_id = ?`,
          [bid]
        )
      : null,
    showOnline
      ? queryAll(
          `SELECT v.id, v.size, v.color, v.color_hex, v.stock, p.id AS product_id, p.name
           FROM variants v JOIN products p ON p.id = v.product_id
           WHERE p.business_id = ? AND p.deleted = 0 AND p.made_to_order = 0 AND v.stock < ?
           ORDER BY v.stock ASC, p.name LIMIT 20`,
          [bid, LOW_STOCK_THRESHOLD]
        )
      : [],
    showOnline
      ? queryOne(
          `SELECT COUNT(DISTINCT p.id) AS products, COALESCE(SUM(v.stock),0) AS units, COALESCE(SUM(v.stock * p.cost_price),0) AS value
           FROM products p LEFT JOIN variants v ON v.product_id = p.id WHERE p.business_id = ? AND p.deleted = 0`,
          [bid]
        )
      : { products: 0, units: 0, value: 0 },
    showOnline
      ? queryAll(
          `SELECT date(created_at, '+330 minutes') AS d, SUM(total) AS revenue, COUNT(*) AS orders
           FROM orders WHERE business_id = ? AND status IN (${REV}) AND created_at >= datetime('now', '-8 days')
           GROUP BY d`,
          [bid]
        )
      : [],
    showOnline
      ? queryAll(
          `SELECT oi.product_name AS name, SUM(oi.qty) AS qty, SUM(oi.qty * (oi.unit_price - oi.unit_cost)) AS profit
           FROM order_items oi JOIN orders o ON o.id = oi.order_id
           WHERE o.business_id = ? AND o.status IN (${REV})
           GROUP BY oi.product_name ORDER BY qty DESC LIMIT 5`,
          [bid]
        )
      : [],
    showOnline
      ? queryAll("SELECT * FROM orders WHERE business_id = ? ORDER BY id DESC LIMIT 6", [bid])
      : [],
    showLocal ? queryAll("SELECT * FROM local_items WHERE business_id = ? ORDER BY stock ASC", [bid]) : [],
    showLocal
      ? queryOne(
          `SELECT COALESCE(SUM(qty * unit_price), 0) AS revenue, COALESCE(SUM(qty * (unit_price - unit_cost)), 0) AS profit
           FROM local_movements WHERE business_id = ? AND type = 'SALE'`,
          [bid]
        )
      : { revenue: 0, profit: 0 },
    showLocal ? queryAll("SELECT * FROM local_movements WHERE business_id = ? ORDER BY id DESC LIMIT 5", [bid]) : [],
    showProjects
      ? queryOne(
          `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) AS active,
            SUM(CASE WHEN status = 'FINISHED' THEN 1 ELSE 0 END) AS finished
           FROM projects WHERE business_id = ?`,
          [bid]
        )
      : { total: 0, active: 0, finished: 0 },
    showProjects
      ? queryOne(
          `SELECT COALESCE(SUM(CASE WHEN kind = 'EXPENSE' THEN amount END), 0) AS expenses,
            COALESCE(SUM(CASE WHEN kind = 'SALE' THEN amount END), 0) AS sales
           FROM project_entries WHERE business_id = ?`,
          [bid]
        )
      : { expenses: 0, sales: 0 },
    showProjects
      ? queryAll("SELECT * FROM projects WHERE business_id = ? AND status = 'ACTIVE' ORDER BY id DESC LIMIT 4", [bid])
      : [],
  ]);

  const localUnits = localItems.reduce((s, i) => s + Number(i.stock || 0), 0);
  const localCostValue = localItems.reduce((s, i) => s + Number(i.stock || 0) * Number(i.cost_price || 0), 0);
  const localLow = localItems.filter((i) => Number(i.stock) <= Number(i.min_stock));

  const totalStockValue = (showOnline ? Number(inventory?.value || 0) : 0) + (showLocal ? localCostValue : 0);
  const totalAlerts = (showOnline ? lowStock.length : 0) + (showLocal ? localLow.length : 0);

  const days = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(Date.now() + 330 * 60000 - i * 86400000);
    const key = dt.toISOString().slice(0, 10);
    const row = daily.find((r) => r.d === key);
    days.push({ key, label: dt.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }), revenue: row?.revenue || 0, orders: row?.orders || 0 });
  }
  const maxRev = Math.max(1, ...days.map((d) => d.revenue));

  const prjExpenses = Number(projectEntries?.expenses || 0);
  const prjSales = Number(projectEntries?.sales || 0);
  const prjProfit = prjSales - prjExpenses;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Hello, {business.name} 👋</h1>
          <p className="text-sm text-slate-500">Stock, sales & business overview at a glance.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {showOnline && (
            <>
              <Link href="/dashboard/products/new" className="btn btn-primary">+ Add online product</Link>
              <Link href="/dashboard/orders?status=PENDING" className="btn btn-outline">Pending orders</Link>
            </>
          )}
          {showLocal && <Link href="/dashboard/local" className="btn btn-outline">Local Stock</Link>}
          {showProjects && <Link href="/dashboard/projects" className="btn btn-outline">Projects</Link>}
        </div>
      </div>

      {/* ── 1. STOCK OVERVIEW (ONLINE + LOCAL) ── */}
      {(showOnline || showLocal) && (
        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Stock Overview</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {showOnline && (
              <Stat
                icon={Boxes}
                label="Online Stock"
                value={`${inventory?.units || 0} pcs`}
                sub={`${inventory?.products || 0} products · cost ${formatMoney(inventory?.value || 0)}`}
                tone="cyan"
              />
            )}
            {showLocal && (
              <Stat
                icon={Warehouse}
                label="Local Stock"
                value={`${localUnits} units`}
                sub={`${localItems.length} items · cost ${formatMoney(localCostValue)}`}
                tone="indigo"
              />
            )}
            <Stat
              icon={Wallet}
              label="Total Stock Value (Cost)"
              value={formatMoney(totalStockValue)}
              sub="Online + Local inventory value"
              tone="emerald"
            />
            <Stat
              icon={AlertTriangle}
              label="Low / Out of Stock"
              value={totalAlerts}
              sub={totalAlerts > 0 ? "Needs restocking" : "All stock levels healthy"}
              tone={totalAlerts > 0 ? "amber" : "slate"}
            />
          </div>
        </section>
      )}

      {/* ── 2. LOW STOCK ALERTS (ONLINE + LOCAL) ── */}
      {totalAlerts > 0 && (
        <div className="card border-amber-300 bg-amber-50 p-4 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-amber-900">
            <AlertTriangle size={18} /> Low Stock Alert – {totalAlerts} item{totalAlerts > 1 ? "s" : ""} need restocking
          </div>
          <div className="flex flex-wrap gap-2">
            {showOnline &&
              lowStock.map((v) => (
                <Link
                  key={`on-${v.id}`}
                  href={`/dashboard/products/${v.product_id}`}
                  className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                    v.stock <= 0 ? "border-rose-300 bg-rose-100 text-rose-800" : "border-amber-300 bg-white text-amber-900"
                  }`}
                >
                  <span className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ background: v.color_hex }} />
                  [Online] {v.name} · {v.size} · {v.color}
                  <span className="font-bold">{v.stock <= 0 ? "OUT" : `${v.stock} left`}</span>
                </Link>
              ))}
            {showLocal &&
              localLow.slice(0, 15).map((it) => (
                <Link
                  key={`loc-${it.id}`}
                  href="/dashboard/local"
                  className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                    it.stock <= 0 ? "border-rose-300 bg-rose-100 text-rose-800" : "border-amber-300 bg-white text-amber-900"
                  }`}
                >
                  [Local] {it.name}
                  <span className="font-bold">{it.stock <= 0 ? "OUT" : `${it.stock} ${it.unit}`}</span>
                </Link>
              ))}
          </div>
        </div>
      )}

      {/* ── 3. LOCAL STOCK ACTIVITY & PROJECTS OVERVIEW ── */}
      {(showLocal || showProjects) && (
        <div className="grid gap-4 lg:grid-cols-2">
          {showLocal && (
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="font-semibold">Local Stock & Offline Sales</h2>
                  <p className="text-xs text-slate-500">
                    Sales: <b>{formatMoney(localSales?.revenue || 0)}</b> · Profit:{" "}
                    <b className="text-emerald-700">{formatMoney(localSales?.profit || 0)}</b>
                  </p>
                </div>
                <Link href="/dashboard/local" className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
                  Manage <ArrowRight size={14} />
                </Link>
              </div>
              {localMovements.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-400">No local stock movements yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {localMovements.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{m.item_name}</p>
                        <p className="text-xs text-slate-400">{m.type} · {formatDate(m.created_at)}</p>
                      </div>
                      <span className={`font-bold ${m.type === "IN" ? "text-emerald-700" : "text-slate-800"}`}>
                        {m.type === "IN" ? `+${m.qty}` : `-${m.qty}`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {showProjects && (
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="flex items-center gap-1.5 font-semibold">
                    <FolderKanban size={17} /> Projects & Ledger ({projectCounts?.active || 0} active / {projectCounts?.finished || 0} done)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Expenses: <b className="text-rose-600">{formatMoney(prjExpenses)}</b> · Sales:{" "}
                    <b className="text-indigo-700">{formatMoney(prjSales)}</b> · Profit:{" "}
                    <b className={prjProfit >= 0 ? "text-emerald-700" : "text-rose-600"}>{formatMoney(prjProfit)}</b>
                  </p>
                </div>
                <Link href="/dashboard/projects" className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
                  View all <ArrowRight size={14} />
                </Link>
              </div>
              {recentProjects.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-400">No active projects right now.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {recentProjects.map((p) => (
                    <li key={p.id}>
                      <Link href={`/dashboard/projects/${p.id}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-slate-50">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{p.name}</p>
                          <p className="text-xs text-slate-400">{p.project_date}</p>
                        </div>
                        <span className="text-xs font-semibold text-brand-600">Open →</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── 4. ONLINE ORDERS & REVENUE ── */}
      {showOnline && counts && (
        <>
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Online Orders & Revenue</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <Stat icon={ShoppingBag} label="Total orders" value={counts.total || 0} sub={`${counts.processing || 0} in progress`} />
              <Stat icon={Clock} label="Pending orders" value={counts.pending || 0} sub="Waiting for confirmation" tone="amber" />
              <Stat icon={CheckCircle2} label="Completed / Delivered" value={counts.delivered || 0} sub={`${counts.cancelled || 0} cancelled / returned`} tone="emerald" />
              <Stat icon={TrendingUp} label="Online Net Profit" value={formatMoney(counts.profit)} sub={`Delivered: ${formatMoney(counts.delivered_profit)}`} tone="emerald" />
              <div className="col-span-2 lg:col-span-4">
                <Stat icon={Wallet} label="Online Revenue (excl. cancelled & returned)" value={formatMoney(counts.revenue)} sub={`Delivered & collected: ${formatMoney(counts.delivered_revenue)} · incl. delivery fees`} tone="indigo" />
              </div>
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="card p-5 lg:col-span-2">
              <h2 className="font-semibold">Online Revenue – last 7 days</h2>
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
              <h2 className="font-semibold">Recent online orders</h2>
              <Link href="/dashboard/orders" className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
                View all <ArrowRight size={14} />
              </Link>
            </div>
            {recent.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-10 text-center text-sm text-slate-400">
                <PackageX size={32} />
                No orders yet.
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
        </>
      )}
    </div>
  );
}
