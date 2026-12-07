import Link from "next/link";
import { Search, ShoppingBag } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { db, plainAll } from "@/lib/db";
import { formatMoney, formatDate, STATUS_META } from "@/lib/utils";
import StatusBadge, { PaymentBadge } from "@/components/StatusBadge";

export const metadata = { title: "Orders" };

const TABS = ["ALL", "PENDING", "CONFIRMED", "PACKING", "DISPATCHED", "DELIVERED", "CANCELLED", "RETURNED"];

export default async function OrdersPage({ searchParams }) {
  const business = await requireBusiness();
  const sp = await searchParams;
  const status = TABS.includes(sp?.status) ? sp.status : "ALL";
  const q = String(sp?.q || "").trim();

  const countsRows = db.prepare("SELECT status, COUNT(*) AS c FROM orders WHERE business_id = ? GROUP BY status").all(business.id);
  const counts = Object.fromEntries(countsRows.map((r) => [r.status, r.c]));
  counts.ALL = countsRows.reduce((s, r) => s + r.c, 0);

  const where = ["business_id = ?"];
  const args = [business.id];
  if (status !== "ALL") { where.push("status = ?"); args.push(status); }
  if (q) { where.push("(code LIKE ? OR customer_name LIKE ? OR phone LIKE ? OR invoice_no LIKE ?)"); args.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`); }
  const orders = plainAll(
    db.prepare(
      `SELECT o.*, (SELECT SUM(qty) FROM order_items WHERE order_id = o.id) AS pieces
       FROM orders o WHERE ${where.join(" AND ")} ORDER BY o.id DESC LIMIT 300`
    ).all(...args)
  );

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Orders</h1>
        <p className="text-sm text-slate-500">New orders arrive as <b>Pending</b> – confirm them after verifying the customer to deduct stock and create the invoice.</p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          {TABS.map((t) => (
            <Link key={t} href={`/dashboard/orders?status=${t}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium ${
                status === t ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              }`}>
              {t === "ALL" ? "All" : STATUS_META[t].label}
              <span className={`rounded-full px-1.5 text-xs ${status === t ? "bg-white/20" : t === "PENDING" && counts[t] ? "bg-amber-400 text-amber-950" : "bg-slate-100"}`}>{counts[t] || 0}</span>
            </Link>
          ))}
        </div>
        <form className="relative lg:ml-auto lg:w-72">
          <input type="hidden" name="status" value={status} />
          <Search size={16} className="absolute left-3 top-3 text-slate-400" />
          <input className="input pl-9" name="q" defaultValue={q} placeholder="Order ID, name, phone, invoice…" />
        </form>
      </div>

      {orders.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 p-12 text-center text-slate-400">
          <ShoppingBag size={36} /> No orders found.
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-12 gap-3 border-b border-slate-100 bg-slate-50 px-5 py-2.5 text-xs font-medium text-slate-500 md:grid">
            <span className="col-span-3">Customer</span>
            <span className="col-span-2">Order</span>
            <span className="col-span-2">Date</span>
            <span className="col-span-1 text-center">Pcs</span>
            <span className="col-span-2">Status</span>
            <span className="col-span-2 text-right">Total</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/dashboard/orders/${o.id}`} className="grid grid-cols-2 items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-slate-50 md:grid-cols-12 md:px-5">
                  <div className="col-span-1 min-w-0 md:col-span-3">
                    <p className="truncate text-sm font-semibold">{o.customer_name}</p>
                    <p className="truncate text-xs text-slate-400">{o.phone} · {o.city || o.address}</p>
                  </div>
                  <div className="col-span-1 text-right md:col-span-2 md:text-left">
                    <p className="font-mono text-xs font-semibold">{o.code}</p>
                    {o.invoice_no && <p className="text-[11px] text-slate-400">{o.invoice_no}</p>}
                  </div>
                  <p className="hidden text-xs text-slate-500 md:col-span-2 md:block">{formatDate(o.created_at)}</p>
                  <p className="hidden text-center text-sm md:col-span-1 md:block">{o.pieces}</p>
                  <div className="col-span-1 flex flex-wrap gap-1 md:col-span-2">
                    <StatusBadge status={o.status} />
                    <PaymentBadge order={o} />
                  </div>
                  <p className="col-span-1 text-right text-sm font-bold md:col-span-2">{formatMoney(o.total)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
