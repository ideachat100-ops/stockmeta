"use client";

import { useRef, useState } from "react";
import { Download, Printer, Share2, Loader2, Check } from "lucide-react";
import { formatMoney, formatDate, fileUrl } from "@/lib/utils";
import { generatePdfBlob, shareGeneratedFile, triggerDownload } from "@/lib/invoiceExport";

const TYPE_TITLES = {
  EXPENSES: "Expenses Report (වියදම් වාර්තාව)",
  SALES: "Sales Report (විකුණුම් වාර්තාව)",
  COMBINED: "Combined Report — Expenses & Sales (සම්පූර්ණ වාර්තාව)",
};

export default function ProjectReportView({
  business,
  projectLabel,
  projectDate,
  type = "COMBINED",
  expenses = [],
  sales = [],
  backHref = "/dashboard/projects/finished",
}) {
  const sheetRef = useRef(null);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");

  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalSales = sales.reduce((s, e) => s + Number(e.amount || 0), 0);
  const netProfit = totalSales - totalExpenses;

  const showExpenses = type === "EXPENSES" || type === "COMBINED";
  const showSales = type === "SALES" || type === "COMBINED";
  const safeName = `${projectLabel.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${type.toLowerCase()}-report`;

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3000);
  };

  const downloadPdf = async () => {
    if (!sheetRef.current || busy) return;
    setBusy("download");
    try {
      const blob = await generatePdfBlob(sheetRef.current);
      triggerDownload(blob, `${safeName}.pdf`);
    } finally {
      setBusy("");
    }
  };

  const sharePdf = async () => {
    if (!sheetRef.current || busy) return;
    setBusy("pdf");
    try {
      const result = await shareGeneratedFile({
        element: sheetRef.current,
        kind: "pdf",
        filenameBase: safeName,
        title: `${projectLabel} – ${TYPE_TITLES[type]}`,
        text: `${business.name} · ${projectLabel}`,
      });
      if (result === "downloaded") showNotice("PDF downloaded to share");
      else if (result === "shared") showNotice("Shared!");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-12 print:bg-white print:pb-0">
      <div className="no-print sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-2">
          <a href={backHref} className="btn btn-outline btn-sm">
            ← Back to Finished Projects
          </a>
          <span className="text-xs font-semibold text-slate-500">{TYPE_TITLES[type]}</span>
          {notice && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              <Check size={12} /> {notice}
            </span>
          )}
          <div className="ml-auto flex flex-wrap gap-2">
            <button type="button" onClick={sharePdf} disabled={!!busy} className="btn btn-outline btn-sm">
              {busy === "pdf" ? <Loader2 size={14} className="animate-spin" /> : <Share2 size={14} />}
              Share PDF
            </button>
            <button type="button" onClick={() => window.print()} className="btn btn-outline btn-sm">
              <Printer size={14} /> Print
            </button>
            <button type="button" onClick={downloadPdf} disabled={!!busy} className="btn btn-primary btn-sm">
              {busy === "download" ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              {busy === "download" ? "Generating…" : "Download PDF"}
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-4xl px-4 print:mt-0 print:px-0">
        <div ref={sheetRef} className="rounded-2xl bg-white p-6 shadow-sm sm:p-10 print:rounded-none print:shadow-none">
          {/* Report Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start">
            <div className="flex items-start gap-4">
              {business.logo && (
                <img
                  src={fileUrl(business.logo)}
                  alt={business.name}
                  className="h-14 w-14 rounded-xl object-cover ring-1 ring-slate-200"
                />
              )}
              <div>
                <h1 className="text-xl font-extrabold text-slate-900">{business.name}</h1>
                {business.address && <p className="mt-0.5 whitespace-pre-line text-xs text-slate-600">{business.address}</p>}
                {business.phone && <p className="text-xs text-slate-600">Tel: {business.phone}</p>}
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">{TYPE_TITLES[type]}</p>
              <p className="mt-1 text-lg font-extrabold text-slate-900">{projectLabel}</p>
              {projectDate && <p className="text-xs text-slate-500">Project Date: {projectDate}</p>}
              <p className="text-xs text-slate-400">Generated: {new Date().toLocaleDateString("en-GB")}</p>
            </div>
          </div>

          {/* Summary Boxes */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {showExpenses && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                <p className="text-xs font-medium text-rose-700">Total Expenses ({expenses.length})</p>
                <p className="mt-1 text-xl font-extrabold text-rose-700">{formatMoney(totalExpenses)}</p>
              </div>
            )}
            {showSales && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
                <p className="text-xs font-medium text-indigo-700">Total Sales ({sales.length})</p>
                <p className="mt-1 text-xl font-extrabold text-indigo-700">{formatMoney(totalSales)}</p>
              </div>
            )}
            {type === "COMBINED" && (
              <div className={`rounded-xl border p-4 ${netProfit >= 0 ? "border-emerald-200 bg-emerald-50/60" : "border-rose-200 bg-rose-50/60"}`}>
                <p className="text-xs font-medium text-slate-700">Net Profit (Sales − Expenses)</p>
                <p className={`mt-1 text-xl font-extrabold ${netProfit >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                  {formatMoney(netProfit)}
                </p>
              </div>
            )}
          </div>

          {/* Expenses Table */}
          {showExpenses && (
            <div className="mt-8">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-rose-700">
                Expenses Details ({expenses.length})
              </h2>
              {expenses.length === 0 ? (
                <p className="rounded-xl border border-slate-200 p-4 text-center text-xs text-slate-400">No expenses recorded.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-y border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <th className="px-3 py-2 text-left font-semibold">Date</th>
                      <th className="px-3 py-2 text-left font-semibold">Expense Title</th>
                      <th className="px-3 py-2 text-left font-semibold">Note</th>
                      <th className="px-3 py-2 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expenses.map((e) => (
                      <tr key={e.id}>
                        <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-500">
                          {formatDate(e.entry_date || e.created_at, false)}
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {e.title}
                          {e.project_name && <span className="ml-1.5 text-xs text-slate-400">({e.project_name})</span>}
                        </td>
                        <td className="px-3 py-2 text-xs text-slate-500">{e.note || "—"}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-rose-600">
                          {formatMoney(e.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                      <td colSpan={3} className="px-3 py-2 text-right">Total Expenses</td>
                      <td className="px-3 py-2 text-right text-rose-700">{formatMoney(totalExpenses)}</td>
                    </tr>
                  </tfoot>
                </table>
              )}
            </div>
          )}

          {/* Sales Table */}
          {showSales && (
            <div className="mt-8">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-indigo-700">
                Sales Details ({sales.length})
              </h2>
              {sales.length === 0 ? (
                <p className="rounded-xl border border-slate-200 p-4 text-center text-xs text-slate-400">No sales recorded.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-y border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <th className="px-3 py-2 text-left font-semibold">Date</th>
                      <th className="px-3 py-2 text-left font-semibold">Item / Sale</th>
                      <th className="px-3 py-2 text-left font-semibold">Buyer</th>
                      <th className="px-3 py-2 text-center font-semibold">Qty</th>
                      <th className="px-3 py-2 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sales.map((s) => (
                      <tr key={s.id}>
                        <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-500">
                          {formatDate(s.entry_date || s.created_at, false)}
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {s.title}
                          {s.project_name && <span className="ml-1.5 text-xs text-slate-400">({s.project_name})</span>}
                        </td>
                        <td className="px-3 py-2 text-xs text-slate-600">{s.customer_name || "—"}</td>
                        <td className="px-3 py-2 text-center text-xs">{s.qty} {s.unit}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-indigo-700">
                          {formatMoney(s.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                      <td colSpan={4} className="px-3 py-2 text-right">Total Sales</td>
                      <td className="px-3 py-2 text-right text-indigo-700">{formatMoney(totalSales)}</td>
                    </tr>
                  </tfoot>
                </table>
              )}
            </div>
          )}

          <div className="mt-10 border-t border-slate-200 pt-4 text-center text-xs text-slate-400">
            {business.name} · StockMate Project Report
          </div>
        </div>
      </div>
    </div>
  );
}
