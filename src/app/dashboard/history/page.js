import Link from "next/link";
import { Download, FileSpreadsheet, History, Search } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { queryAll } from "@/lib/db";
import { formatDate, formatMoney, REVENUE_STATUSES, STATUS_META } from "@/lib/utils";
import StatusBadge, { PaymentBadge } from "@/components/StatusBadge";

export const metadata = { title: "Order History" };

const STATUSES = ["ALL", "PENDING", "CONFIRMED", "PACKING", "DISPATCHED", "DELIVERED", "CANCELLED", "RETURNED"];

export default async function OrderHistoryPage({ searchParams }) {
  const business = await requireBusiness();
  const sp = await searchParams;
  const status = STATUSES.includes(sp?.status) ? sp.status : "ALL";
  const from = String(sp?.from || "").trim();
  const to = String(sp?.to || "").trim();
  const q = String(sp?.q || "").trim();

  const where = ["business_id = ?"];
  const args = [business.id];
  if (status !== "ALL") {
    where.push("status = ?");
    args.push(status);
  }
  if (from) {
    where.push("date(created_at, '+330 minutes') >= ?");
    args.push(from);
  }
  if (to) {
    where.push("date(created_at, '+330 minutes') <= ?");
    args.push(to);
  }
  if (q) {
    where.push("(code LIKE ? OR customer_name LIKE ? OR phone LIKE ? OR invoice_no LIKE ?)");
    args.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  }

  const orders = await queryAll(
    `SELECT * FROM orders WHERE ${where.join(" AND ")} ORDER BY id DESC`,
    args
  );

  const ids = orders.map((o) => o.id);
  const items = ids.length
    ? await queryAll(
        `SELECT order_id, product_name, size, color, qty FROM order_items WHERE order_id IN (${ids.map(() => "?").join(",")})`,
        ids
      )
    : [];

  const itemsByOrder = new Map();
  for (const it of items) {
    if (!itemsByOrder.has(it.order_id)) itemsByOrder.set(it.order_id, []);
    itemsByOrder.get(it.order_id).push(it);
  }

  let totalPieces = 0;
  let totalRevenue = 0;
  let totalProfit = 0;
  for (const o of orders) {
    const oItems = itemsByOrder.get(o.id) || [];
    const pcs = oItems.reduce((s, i) => s + Number(i.qty || 0), 0);
    if (REVENUE_STATUSES.includes(o.status)) {
      totalPieces += pcs;
      totalRevenue += Number(o.total || 0);
      totalProfit += Number(o.subtotal || 0) - Number(o.cost_total || 0);
    }
  }

  const exportParams = new URLSearchParams();
  if (status !== "ALL") exportParams.set("status", status);
  if (from) exportParams.set("from", from);
  if (to) exportParams.set("to", to);
  if (q) exportParams.set("q", q);
  const qs = exportParams.toString();

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <History size={22} /> Order History
          </h1>
          <p className="text-sm text-slate-500">Complete record of all your orders with Excel export.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/export/history?format=xls${qs ? `&${qs}` : ""}`} className="btn btn-primary">
            <FileSpreadsheet size={16} /> Download Excel (.xls)
          </a>
          <a href={`/api/export/history?format=csv${qs ? `&${qs}` : ""}`} className="btn btn-outline">
            <Download size={16} /> CSV
          </a>
        </div>
      </div>

      {/* Filters */}
      <form className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className="label text-xs" htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={status} className="input py-2">
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s === "ALL" ? "All statuses" : STATUS_META[s].label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label text-xs" htmlFor="from">From date</label>
          <input id="from" name="from" type="date" defaultValue={from} className="input py-2" />
        </div>
        <div>
          <label className="label text-xs" htmlFor="to">To date</label>
          <input id="to" name="to" type="date" defaultValue={to} className="input py-2" />
        </div>
        <div>
          <label className="label text-xs" htmlFor="q">Search</label>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <input id="q" name="q" defaultValue={q} placeholder="Order ID, name, phone…" className="input py-2 pl-9" />
          </div>
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" className="btn btn-brand flex-1 py-2">Filter</button>
          {(status !== "ALL" || from || to || q) && (
            <Link href="/dashboard/history" className="btn btn-outline py-2">Reset</Link>
          )}
        </div>
      </form>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs text-slate-500">Orders shown</p>
          <p className="mt-1 text-xl font-bold">{orders.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">Confirmed pieces</p>
          <p className="mt-1 text-xl font-bold">{totalPieces} pcs</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">Revenue (active/delivered)</p>
          <p className="mt-1 text-xl font-bold text-indigo-700">{formatMoney(totalRevenue)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">Estimated profit</p>
          <p className="mt-1 text-xl font-bold text-emerald-700">{formatMoney(totalProfit)}</p>
        </div>
      </div>

      {/* Full History Table */}
      {orders.length === 0 ? (
        <div className="card p-12 text-center text-sm text-slate-400">
          No orders match your filter.
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Order / Date</th>
                  <th className="px-4 py-3 text-left font-medium">Customer</th>
                  <th className="px-4 py-3 text-left font-medium">Items</th>
                  <th className="px-4 py-3 text-left font-medium">Status & Payment</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 text-right font-medium">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => {
                  const oItems = itemsByOrder.get(o.id) || [];
                  const isRev = REVENUE_STATUSES.includes(o.status);
                  const profit = isRev ? Number(o.subtotal || 0) - Number(o.cost_total || 0) : 0;
                  return (
                    <tr key={o.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3 align-top">
                        <Link href={`/dashboard/orders/${o.id}`} className="font-mono font-bold text-brand-600 hover:underline">
                          {o.code}
                        </Link>
                        {o.invoice_no && <p className="text-[11px] text-slate-400">{o.invoice_no}</p>}
                        <p className="text-xs text-slate-500">{formatDate(o.created_at)}</p>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <p className="font-semibold">{o.customer_name}</p>
                        <p className="text-xs text-slate-500">{o.phone}</p>
                        <p className="max-w-xs truncate text-xs text-slate-400" title={o.address}>
                          {o.address}{o.city ? `, ${o.city}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-top text-xs text-slate-600">
                        {oItems.map((it, idx) => (
                          <p key={idx}>{it.qty} × {it.product_name} ({it.size}/{it.color})</p>
                        ))}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 align-top">
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge status={o.status} />
                          <PaymentBadge order={o} />
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right align-top font-bold">
                        {formatMoney(o.total)}
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3 text-right align-top font-semibold ${isRev ? "text-emerald-700" : "text-slate-400"}`}>
                        {isRev ? formatMoney(profit) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
