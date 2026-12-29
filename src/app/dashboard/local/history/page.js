import Link from "next/link";
import { ArrowLeft, ClipboardList, Download, FileSpreadsheet, FileText, Search } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { queryAll } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/utils";

export const metadata = { title: "Local Stock Log & Sales" };

const TYPES = [
  ["ALL", "All activity"],
  ["IN", "Stock In"],
  ["OUT", "Stock Out"],
  ["SALE", "Offline Sales"],
];

const TYPE_BADGE = {
  IN: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  OUT: "bg-amber-100 text-amber-800 ring-amber-200",
  SALE: "bg-indigo-100 text-indigo-800 ring-indigo-200",
};

export default async function LocalHistoryPage({ searchParams }) {
  const business = await requireBusiness();
  const sp = await searchParams;
  const type = ["ALL", "IN", "OUT", "SALE"].includes(sp?.type) ? sp.type : "ALL";
  const from = String(sp?.from || "").trim();
  const to = String(sp?.to || "").trim();
  const q = String(sp?.q || "").trim();

  const where = ["business_id = ?"];
  const args = [business.id];
  if (type !== "ALL") {
    where.push("type = ?");
    args.push(type);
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
    where.push("(item_name LIKE ? OR customer_name LIKE ? OR note LIKE ?)");
    args.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  const localRows = await queryAll(
    `SELECT * FROM local_movements WHERE ${where.join(" AND ")} ORDER BY id DESC LIMIT 500`,
    args
  );

  let projectSales = [];
  if (type === "ALL" || type === "SALE") {
    const pWhere = ["e.business_id = ?", "e.kind = 'SALE'", "p.connect_local = 1"];
    const pArgs = [business.id];
    if (from) { pWhere.push("date(e.created_at, '+330 minutes') >= ?"); pArgs.push(from); }
    if (to) { pWhere.push("date(e.created_at, '+330 minutes') <= ?"); pArgs.push(to); }
    if (q) { pWhere.push("(e.title LIKE ? OR e.customer_name LIKE ? OR e.note LIKE ? OR p.name LIKE ?)"); pArgs.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`); }
    const pRows = await queryAll(
      `SELECT e.*, p.name AS project_name FROM project_entries e JOIN projects p ON p.id = e.project_id WHERE ${pWhere.join(" AND ")} ORDER BY e.id DESC LIMIT 500`,
      pArgs
    );
    projectSales = pRows.map((p) => ({
      id: `prj-${p.id}`,
      rawId: p.id,
      project_id: p.project_id,
      project_name: p.project_name,
      item_name: p.title,
      type: "SALE",
      qty: p.qty || 1,
      unit_price: Number(p.qty || 1) > 0 ? Number(p.amount) / Number(p.qty || 1) : Number(p.amount),
      unit_cost: 0,
      customer_name: p.customer_name || "",
      payment_method: "PROJECT",
      invoice_no: p.invoice_no,
      note: p.note,
      created_at: p.created_at,
      source: "PROJECT",
    }));
  }

  const rows = [...localRows.map((r) => ({ ...r, source: "LOCAL" })), ...projectSales].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  let salesTotal = 0;
  let salesProfit = 0;
  for (const r of rows) {
    if (r.type === "SALE") {
      salesTotal += Number(r.qty) * Number(r.unit_price);
      salesProfit += Number(r.qty) * (Number(r.unit_price) - Number(r.unit_cost));
    }
  }

  const qs = new URLSearchParams();
  qs.set("type", "movements");
  if (type !== "ALL") qs.set("moveType", type);
  if (from) qs.set("from", from);
  if (to) qs.set("to", to);
  if (q) qs.set("q", q);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href="/dashboard/local" className="mb-1 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900">
            <ArrowLeft size={14} /> Local Inventory
          </Link>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <ClipboardList size={22} /> Local Stock Log & Offline Sales
          </h1>
          <p className="text-sm text-slate-500">Every local restock, usage, and walk-in sale recorded.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/export/local?${qs.toString()}&format=xls`} className="btn btn-primary">
            <FileSpreadsheet size={16} /> Download Excel (.xls)
          </a>
          <a href={`/api/export/local?${qs.toString()}&format=csv`} className="btn btn-outline">
            <Download size={16} /> CSV
          </a>
        </div>
      </div>

      <form className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className="label text-xs">Type</label>
          <select name="type" defaultValue={type} className="input py-2">
            {TYPES.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </div>
        <div>
          <label className="label text-xs">From date</label>
          <input name="from" type="date" defaultValue={from} className="input py-2" />
        </div>
        <div>
          <label className="label text-xs">To date</label>
          <input name="to" type="date" defaultValue={to} className="input py-2" />
        </div>
        <div>
          <label className="label text-xs">Search</label>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <input name="q" defaultValue={q} placeholder="Item, customer, note…" className="input py-2 pl-9" />
          </div>
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" className="btn btn-brand flex-1 py-2">Filter</button>
          {(type !== "ALL" || from || to || q) && (
            <Link href="/dashboard/local/history" className="btn btn-outline py-2">Reset</Link>
          )}
        </div>
      </form>

      <div className="grid grid-cols-3 gap-3">
        <div className="card p-4">
          <p className="text-xs text-slate-500">Entries</p>
          <p className="mt-1 text-xl font-bold">{rows.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">Offline Sales Total</p>
          <p className="mt-1 text-xl font-bold text-indigo-700">{formatMoney(salesTotal)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">Offline Sales Profit</p>
          <p className="mt-1 text-xl font-bold text-emerald-700">{formatMoney(salesProfit)}</p>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="card p-12 text-center text-sm text-slate-400">No local stock movements yet.</div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Date</th>
                  <th className="px-4 py-3 text-left font-medium">Item</th>
                  <th className="px-4 py-3 text-left font-medium">Type</th>
                  <th className="px-4 py-3 text-right font-medium">Qty</th>
                  <th className="px-4 py-3 text-left font-medium">Customer / Note</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 text-right font-medium">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => {
                  const amount = Number(r.qty) * Number(r.unit_price);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{formatDate(r.created_at)}</td>
                      <td className="px-4 py-3 font-semibold">
                        {r.item_name}
                        {r.source === "PROJECT" && (
                          <span className="ml-2 badge bg-indigo-50 text-indigo-700 ring-indigo-200">
                            Project: {r.project_name}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`badge ${TYPE_BADGE[r.type] || "bg-slate-100 text-slate-700 ring-slate-200"}`}>
                          {r.type}
                        </span>
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3 text-right font-bold ${r.type === "IN" ? "text-emerald-700" : "text-slate-900"}`}>
                        {r.type === "IN" ? `+${r.qty}` : `-${r.qty}`}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {r.customer_name && <span className="font-medium text-slate-800">{r.customer_name} ({r.payment_method}) · </span>}
                        {r.note || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                        {r.type === "SALE" ? formatMoney(amount) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {r.type === "SALE" ? (
                          <Link
                            href={r.source === "PROJECT" ? `/dashboard/projects/${r.project_id}/bill/${r.rawId}` : `/dashboard/local/invoice/${r.id}`}
                            className="btn btn-outline btn-sm"
                          >
                            <FileText size={13} /> {r.invoice_no || "Invoice"}
                          </Link>
                        ) : (
                          "—"
                        )}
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
