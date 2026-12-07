"use client";

import { useRef, useState } from "react";
import { Download, Printer, Share2, Loader2, Check } from "lucide-react";
import { formatMoney, formatDate, fileUrl, paymentLabel } from "@/lib/utils";

export default function InvoiceView({ business, order, items, backHref }) {
  const sheetRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const downloadPdf = async () => {
    if (!sheetRef.current || busy) return;
    setBusy(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import("html2canvas-pro"),
        import("jspdf"),
      ]);
      const canvas = await html2canvas(sheetRef.current, {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const imgW = pageW - 16;
      const imgH = (canvas.height * imgW) / canvas.width;
      pdf.addImage(imgData, "PNG", 8, 8, imgW, Math.min(imgH, pageH - 16));
      pdf.save(`${order.invoice_no || order.code}.pdf`);
    } finally {
      setBusy(false);
    }
  };

  const shareInvoice = async () => {
    const url = `${window.location.origin}/track/${order.code}/invoice`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Invoice ${order.invoice_no || order.code} – ${business.name}`,
          text: `Invoice for order ${order.code} (${formatMoney(order.total)})`,
          url,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copy invoice link:", url);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const paid = order.payment_status === "PAID";

  return (
    <div className="min-h-screen bg-slate-100 pb-12 print:bg-white print:pb-0">
      <div className="no-print sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2">
          {backHref && (
            <a href={backHref} className="btn btn-outline btn-sm">
              ← Back
            </a>
          )}
          <span className="font-mono text-sm font-semibold text-slate-600">
            {order.invoice_no || order.code}
          </span>
          <div className="ml-auto flex flex-wrap gap-2">
            <button type="button" onClick={shareInvoice} className="btn btn-outline btn-sm">
              {copied ? <Check size={14} /> : <Share2 size={14} />}
              {copied ? "Link copied" : "Share"}
            </button>
            <button type="button" onClick={() => window.print()} className="btn btn-outline btn-sm">
              <Printer size={14} /> Print
            </button>
            <button type="button" onClick={downloadPdf} disabled={busy} className="btn btn-primary btn-sm">
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              {busy ? "Generating…" : "Download PDF"}
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-3xl px-4 print:mt-0 print:px-0">
        <div ref={sheetRef} className="rounded-2xl bg-white p-6 shadow-sm sm:p-10 print:rounded-none print:shadow-none">
          <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-6 sm:flex-row sm:items-start">
            <div className="flex items-start gap-4">
              {business.logo && (
                <img
                  src={fileUrl(business.logo)}
                  alt={business.name}
                  className="h-16 w-16 rounded-xl object-cover ring-1 ring-slate-200"
                />
              )}
              <div>
                <h1 className="text-xl font-extrabold text-slate-900">{business.name}</h1>
                {business.tagline && <p className="text-xs text-slate-500">{business.tagline}</p>}
                {business.address && <p className="mt-1 whitespace-pre-line text-xs text-slate-600">{business.address}</p>}
                {business.phone && <p className="text-xs text-slate-600">Tel: {business.phone}</p>}
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Invoice</p>
              <p className="font-mono text-lg font-extrabold text-slate-900">{order.invoice_no || order.code}</p>
              <p className="text-xs text-slate-500">Order: {order.code}</p>
              <p className="text-xs text-slate-500">Date: {formatDate(order.invoice_date || order.created_at, false)}</p>
              <span
                className={`mt-2 inline-block rounded-full px-3 py-0.5 text-xs font-bold ${
                  paid
                    ? "bg-emerald-100 text-emerald-800"
                    : order.payment_method === "COD"
                    ? "bg-orange-100 text-orange-800"
                    : "bg-sky-100 text-sky-800"
                }`}
              >
                {paymentLabel(order)}
              </span>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Bill / Deliver To</p>
              <p className="mt-1 font-semibold text-slate-900">{order.customer_name}</p>
              <p className="text-sm text-slate-600">{order.phone}</p>
              <p className="whitespace-pre-line text-sm text-slate-600">
                {order.address}
                {order.city ? `, ${order.city}` : ""}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Payment Method</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {order.payment_method === "COD" ? "Cash on Delivery (COD)" : "Bank Transfer"}
              </p>
              <p className="text-xs text-slate-500">
                {paid ? "Payment received" : order.payment_method === "COD" ? "Payable upon delivery" : "Pending verification"}
              </p>
            </div>
          </div>

          <div className="mt-8 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <th className="px-3 py-2.5 text-left font-semibold">Item</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Size / Color</th>
                  <th className="px-3 py-2.5 text-center font-semibold">Qty</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Price</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((it) => (
                  <tr key={it.id}>
                    <td className="px-3 py-3 font-medium text-slate-900">{it.product_name}</td>
                    <td className="px-3 py-3 text-slate-600">{it.size} / {it.color}</td>
                    <td className="px-3 py-3 text-center">{it.qty}</td>
                    <td className="px-3 py-3 text-right text-slate-600">{formatMoney(it.unit_price)}</td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-900">{formatMoney(it.unit_price * it.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex justify-end">
            <dl className="w-full max-w-xs space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Subtotal</dt>
                <dd className="font-medium">{formatMoney(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Delivery Fee</dt>
                <dd className="font-medium">{formatMoney(order.delivery_fee)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                <dt>Total</dt>
                <dd>{formatMoney(order.total)}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-10 border-t border-slate-200 pt-4 text-center text-xs text-slate-400">
            Thank you for shopping with {business.name}!
          </div>
        </div>
      </div>
    </div>
  );
}
