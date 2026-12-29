"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  RotateCcw,
  Trash2,
  Plus,
  Receipt,
  FileText,
  X,
  ImagePlus,
  TrendingUp,
  TrendingDown,
  Wallet,
} from "lucide-react";
import SubmitButton from "@/components/SubmitButton";
import ConfirmButton from "@/components/ConfirmButton";
import { formatMoney, formatDate, fileUrl } from "@/lib/utils";
import {
  finishProjectAction,
  reopenProjectAction,
  deleteProjectAction,
  addProjectExpenseAction,
  addProjectSaleAction,
  deleteProjectEntryAction,
} from "../actions";

export default function ProjectDetail({ project, expenses, sales, localItems = [] }) {
  const router = useRouter();
  const [billModal, setBillModal] = useState(null); // URL string of bill photo
  const [billFileName, setBillFileName] = useState("");
  const [activeTab, setActiveTab] = useState("BOTH"); // BOTH | EXPENSE | SALE (mobile friendly)

  const [expState, expAction] = useActionState(
    async (prev, fd) => {
      const res = await addProjectExpenseAction(project.id, prev, fd);
      if (res?.ok) setBillFileName("");
      return res;
    },
    null
  );

  const [saleState, saleAction] = useActionState(
    async (prev, fd) => {
      const res = await addProjectSaleAction(project.id, prev, fd);
      if (res?.ok && res.saleId) {
        router.push(`/dashboard/projects/${project.id}/bill/${res.saleId}`);
      }
      return res;
    },
    null
  );

  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalSales = sales.reduce((s, e) => s + Number(e.amount || 0), 0);
  const netProfit = totalSales - totalExpenses;
  const isFinished = project.status === "FINISHED";
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href={isFinished ? "/dashboard/projects/finished" : "/dashboard/projects"}
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft size={14} /> {isFinished ? "Finished Projects" : "Active Projects"}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold">{project.name}</h1>
            {!!project.connect_local && (
              <span className="badge bg-indigo-50 text-indigo-700 ring-indigo-200">Connected to Local Stock</span>
            )}
            <span
              className={`badge ${
                isFinished ? "bg-emerald-100 text-emerald-800 ring-emerald-200" : "bg-blue-100 text-blue-800 ring-blue-200"
              }`}
            >
              {project.status}
            </span>
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
            <Calendar size={12} /> {project.project_date} {project.note && `· ${project.note}`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!isFinished ? (
            <form action={finishProjectAction}>
              <input type="hidden" name="id" value={project.id} />
              <ConfirmButton
                message={`Mark "${project.name}" as Finished? You can still view it anytime under Finished Projects.`}
                className="btn btn-sm bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <CheckCircle2 size={15} /> Finish Project
              </ConfirmButton>
            </form>
          ) : (
            <form action={reopenProjectAction}>
              <input type="hidden" name="id" value={project.id} />
              <button type="submit" className="btn btn-outline btn-sm">
                <RotateCcw size={14} /> Reopen Project
              </button>
            </form>
          )}
          <form action={deleteProjectAction}>
            <input type="hidden" name="id" value={project.id} />
            <ConfirmButton
              message={`Permanently delete "${project.name}" and all its expenses & sales?`}
              className="btn btn-outline btn-sm text-rose-600"
            >
              <Trash2 size={14} /> Delete
            </ConfirmButton>
          </form>
        </div>
      </div>

      {/* Project Top Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="card p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Total Expenses (වියදම්)</p>
            <TrendingDown size={18} className="text-rose-500" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-rose-600">{formatMoney(totalExpenses)}</p>
          <p className="text-xs text-slate-400">{expenses.length} expense entries</p>
        </div>

        <div className="card p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Total Sales / Income (විකුණුම්)</p>
            <Wallet size={18} className="text-indigo-500" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-indigo-700">{formatMoney(totalSales)}</p>
          <p className="text-xs text-slate-400">{sales.length} sale entries</p>
        </div>

        <div className="card p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Net Profit (ශුද්ධ ලාභය)</p>
            <TrendingUp size={18} className={netProfit >= 0 ? "text-emerald-600" : "text-rose-500"} />
          </div>
          <p className={`mt-1.5 text-2xl font-extrabold ${netProfit >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
            {formatMoney(netProfit)}
          </p>
          <p className="text-xs text-slate-400">Sales − Expenses</p>
        </div>
      </div>

      {/* View Filter Tabs */}
      <div className="flex gap-1 rounded-xl bg-slate-200/60 p-1 sm:inline-flex">
        {[
          ["BOTH", "All (Expenses & Sales)"],
          ["EXPENSE", `Expenses (${expenses.length})`],
          ["SALE", `Sales (${sales.length})`],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setActiveTab(k)}
            className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold sm:flex-none sm:text-sm ${
              activeTab === k ? "bg-white shadow-sm" : "text-slate-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={`grid gap-6 ${activeTab === "BOTH" ? "lg:grid-cols-2" : "grid-cols-1"}`}>
        {/* ── EXPENSES SECTION ── */}
        {(activeTab === "BOTH" || activeTab === "EXPENSE") && (
          <section className="space-y-4">
            <div className="card p-5">
              <h2 className="mb-3 flex items-center justify-between text-base font-bold text-rose-700">
                <span>Add Expense (වියදමක් එක් කරන්න)</span>
                <span className="text-sm font-semibold">{formatMoney(totalExpenses)}</span>
              </h2>
              <form action={expAction} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label text-xs">Expense Title *</label>
                    <input className="input py-2" name="title" placeholder="e.g. Diesel / Ice / Bait" required />
                  </div>
                  <div>
                    <label className="label text-xs">Price (Rs.) *</label>
                    <input className="input py-2" name="amount" type="number" step="0.01" min="0.01" placeholder="0.00" required />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label text-xs">Date</label>
                    <input className="input py-2" name="entry_date" type="date" defaultValue={today} />
                  </div>
                  <div>
                    <label className="label text-xs">Bill Photo (optional)</label>
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
                      <ImagePlus size={15} />
                      <span className="truncate">{billFileName || "Upload bill photo"}</span>
                      <input
                        type="file"
                        name="bill_photo"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) => setBillFileName(e.target.files?.[0]?.name || "")}
                      />
                    </label>
                  </div>
                </div>

                <input className="input py-2" name="note" placeholder="Optional note…" />

                {expState?.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{expState.error}</p>}
                {expState?.ok && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{expState.ok}</p>}

                <SubmitButton className="btn btn-primary w-full py-2.5" pendingText="Adding…">
                  <Plus size={15} /> Add Expense
                </SubmitButton>
              </form>
            </div>

            <div className="card overflow-hidden">
              <div className="border-b border-slate-100 bg-rose-50/50 px-5 py-3 font-semibold text-slate-800">
                Expenses List ({expenses.length})
              </div>
              {expenses.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-400">No expenses recorded yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {expenses.map((e) => (
                    <li key={e.id} className="flex items-start justify-between gap-3 px-5 py-3 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-900">{e.title}</p>
                        <p className="text-xs text-slate-400">
                          {formatDate(e.entry_date || e.created_at, false)}
                          {e.note ? ` · ${e.note}` : ""}
                        </p>
                        {e.bill_photo && (
                          <button
                            type="button"
                            onClick={() => setBillModal(fileUrl(e.bill_photo))}
                            className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                          >
                            <Receipt size={12} /> View Bill Photo
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-right">
                        <span className="font-bold text-rose-600">{formatMoney(e.amount)}</span>
                        <form action={deleteProjectEntryAction}>
                          <input type="hidden" name="entryId" value={e.id} />
                          <input type="hidden" name="projectId" value={project.id} />
                          <ConfirmButton message="Remove this expense?" className="rounded p-1 text-slate-400 hover:text-rose-600">
                            <Trash2 size={14} />
                          </ConfirmButton>
                        </form>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {/* ── SALES / INCOME SECTION ── */}
        {(activeTab === "BOTH" || activeTab === "SALE") && (
          <section className="space-y-4">
            <div className="card p-5">
              <h2 className="mb-3 flex items-center justify-between text-base font-bold text-indigo-700">
                <span>Add Sale / Income (විකුණුම් / ලාභය)</span>
                <span className="text-sm font-semibold">{formatMoney(totalSales)}</span>
              </h2>
              <form action={saleAction} className="space-y-3">
                {!!project.connect_local && localItems.length > 0 && (
                  <div>
                    <label className="label text-xs">Deduct from Local Stock Item (optional)</label>
                    <select className="input py-2" name="local_item_id" defaultValue="">
                      <option value="">None (record sale only)</option>
                      {localItems.map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.name} ({it.stock} {it.unit} left)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label text-xs">Item / Sale Title *</label>
                    <input className="input py-2" name="title" placeholder="e.g. Tuna Catch / Fish Lot" required />
                  </div>
                  <div>
                    <label className="label text-xs">Total Price (Rs.) *</label>
                    <input className="input py-2" name="amount" type="number" step="0.01" min="0.01" placeholder="0.00" required />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="label text-xs">Qty</label>
                    <input className="input py-2" name="qty" type="number" step="any" min="0.01" defaultValue={1} />
                  </div>
                  <div>
                    <label className="label text-xs">Unit</label>
                    <input className="input py-2" name="unit" defaultValue="kg" placeholder="kg / pcs" />
                  </div>
                  <div>
                    <label className="label text-xs">Date</label>
                    <input className="input py-2" name="entry_date" type="date" defaultValue={today} />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label text-xs">Buyer Name (for bill)</label>
                    <input className="input py-2" name="customer_name" placeholder="Customer / Trader name" />
                  </div>
                  <div>
                    <label className="label text-xs">Buyer Phone (optional)</label>
                    <input className="input py-2" name="customer_phone" type="tel" placeholder="07X XXX XXXX" />
                  </div>
                </div>

                <input className="input py-2" name="note" placeholder="Optional note…" />

                {saleState?.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{saleState.error}</p>}

                <SubmitButton className="btn btn-brand w-full py-2.5" pendingText="Generating bill…">
                  <Plus size={15} /> Add Sale & Print Bill
                </SubmitButton>
              </form>
            </div>

            <div className="card overflow-hidden">
              <div className="border-b border-slate-100 bg-indigo-50/50 px-5 py-3 font-semibold text-slate-800">
                Sales List ({sales.length})
              </div>
              {sales.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-400">No sales recorded yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {sales.map((s) => (
                    <li key={s.id} className="flex items-start justify-between gap-3 px-5 py-3 text-sm">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-semibold text-slate-900">
                            {s.title} <span className="text-xs font-normal text-slate-500">({s.qty} {s.unit})</span>
                          </p>
                          {s.source === "LOCAL" && (
                            <span className="badge bg-emerald-50 text-emerald-700 ring-emerald-200">Local Stock</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          {s.customer_name || "Walk-in / Buyer"} · {formatDate(s.entry_date || s.created_at, false)}
                        </p>
                        <Link
                          href={s.source === "LOCAL" ? `/dashboard/local/invoice/${s.rawId}` : `/dashboard/projects/${project.id}/bill/${s.id}`}
                          className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <FileText size={12} /> Print / Share Bill ({s.invoice_no})
                        </Link>
                      </div>
                      <div className="flex items-center gap-2 text-right">
                        <span className="font-bold text-indigo-700">{formatMoney(s.amount)}</span>
                        {s.source !== "LOCAL" && (
                          <form action={deleteProjectEntryAction}>
                            <input type="hidden" name="entryId" value={s.id} />
                            <input type="hidden" name="projectId" value={project.id} />
                            <ConfirmButton message="Remove this sale?" className="rounded p-1 text-slate-400 hover:text-rose-600">
                              <Trash2 size={14} />
                            </ConfirmButton>
                          </form>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Bill Photo Lightbox Modal */}
      {billModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setBillModal(null)}
        >
          <div className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-2xl bg-white p-2 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setBillModal(null)}
              className="absolute right-3 top-3 rounded-full bg-black/60 p-1.5 text-white hover:bg-black"
            >
              <X size={18} />
            </button>
            <img src={billModal} alt="Expense Bill" className="max-h-[82vh] w-auto rounded-xl object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
