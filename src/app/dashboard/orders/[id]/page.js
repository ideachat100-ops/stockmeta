import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone, MapPin, FileText, Printer, Receipt, CreditCard, Shirt, StickyNote, ExternalLink } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { getOwnerOrder, getOrderItems, getOrderHistory, TRANSITIONS } from "@/lib/orders";
import { formatMoney, formatDate, fileUrl, STATUS_META } from "@/lib/utils";
import StatusBadge, { PaymentBadge } from "@/components/StatusBadge";
import OrderStepper from "@/components/OrderStepper";
import OrderActions from "./OrderActions";
import { updateStatusAction, paymentAction } from "../actions";

export const metadata = { title: "Order details" };

export default async function OrderDetailPage({ params }) {
  const business = await requireBusiness();
  const { id } = await params;
  const order = await getOwnerOrder(business.id, Number(id));
  if (!order) notFound();
  const items = await getOrderItems(order.id);
  const history = (await getOrderHistory(order.id)).reverse();
  const allowed = TRANSITIONS[order.status] || [];
  const profit = order.subtotal - order.cost_total;
  const slipIsPdf = order.payment_slip?.endsWith(".pdf");

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Link href="/dashboard/orders" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft size={16} /> Orders
      </Link>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-2xl font-bold">{order.code}</h1>
            <StatusBadge status={order.status} />
            <PaymentBadge order={order} />
          </div>
          <p className="text-sm text-slate-500">Placed {formatDate(order.created_at)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {order.invoice_no && (
            <Link href={`/dashboard/orders/${order.id}/invoice`} className="btn btn-outline"><FileText size={16} /> Invoice</Link>
          )}
          <Link href={`/print/labels?ids=${order.id}`} target="_blank" className="btn btn-outline"><Printer size={16} /> Shipping label</Link>
        </div>
      </div>

      <div className="card space-y-5 p-5">
        <OrderStepper status={order.status} />
        <OrderActions order={order} allowed={allowed} businessName={business.name} action={updateStatusAction.bind(null, order.id)} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="card">
            <h2 className="border-b border-slate-100 px-5 py-3 font-semibold">Items</h2>
            <ul className="divide-y divide-slate-100">
              {items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    {it.image ? <img src={fileUrl(it.image)} alt="" className="h-full w-full object-cover" /> : <Shirt className="m-auto mt-4 text-slate-300" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{it.product_name}</p>
                    <p className="text-xs text-slate-500">Size <b>{it.size}</b> · {it.color} · Qty <b>{it.qty}</b></p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-semibold">{formatMoney(it.unit_price * it.qty)}</p>
                    <p className="text-xs text-slate-400">{it.qty} × {formatMoney(it.unit_price)}</p>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-slate-100 px-5 py-4 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatMoney(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Delivery fee</dt><dd>{formatMoney(order.delivery_fee)}</dd></div>
              <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatMoney(order.total)}</dd></div>
              <div className="flex justify-between pt-1 text-xs text-emerald-700"><dt>Estimated profit (excl. delivery)</dt><dd>{formatMoney(profit)}</dd></div>
            </dl>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 font-semibold">History</h2>
            <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
              {history.map((h) => (
                <li key={h.id} className="relative">
                  <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full border-2 border-white bg-slate-400" />
                  <p className="text-sm font-medium">{STATUS_META[h.status]?.label || h.status}</p>
                  {h.note && <p className="text-xs text-slate-600">{h.note}</p>}
                  <p className="text-xs text-slate-400">{formatDate(h.created_at)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card space-y-3 p-5 text-sm">
            <h2 className="font-semibold">Customer</h2>
            <p className="text-base font-semibold">{order.customer_name}</p>
            <a href={`tel:${order.phone}`} className="flex items-center gap-2 text-brand-600"><Phone size={15} /> {order.phone}</a>
            <p className="flex gap-2 text-slate-700"><MapPin size={15} className="mt-0.5 shrink-0" /> <span className="whitespace-pre-line">{order.address}{order.city ? `, ${order.city}` : ""}</span></p>
            {order.note && <p className="flex gap-2 rounded-lg bg-amber-50 p-2 text-amber-900"><StickyNote size={15} className="mt-0.5 shrink-0" /> {order.note}</p>}
          </div>

          <div className="card space-y-3 p-5 text-sm">
            <h2 className="flex items-center gap-2 font-semibold"><CreditCard size={16} /> Payment</h2>
            <p>Method: <b>{order.payment_method === "COD" ? "Cash on Delivery" : "Bank Transfer"}</b></p>
            <p>Status: <b className={order.payment_status === "PAID" ? "text-emerald-700" : "text-orange-600"}>{order.payment_status === "PAID" ? "Paid" : "Not paid yet"}</b></p>
            {order.payment_method === "BANK" && (
              order.payment_slip ? (
                <a href={fileUrl(order.payment_slip)} target="_blank" className="block overflow-hidden rounded-xl border border-slate-200 hover:opacity-90">
                  {slipIsPdf ? (
                    <span className="flex items-center gap-2 p-3"><Receipt size={16} /> View payment slip (PDF) <ExternalLink size={14} /></span>
                  ) : (
                    <img src={fileUrl(order.payment_slip)} alt="Payment slip" className="max-h-72 w-full object-contain bg-slate-50" />
                  )}
                </a>
              ) : (
                <p className="text-xs text-slate-400">No slip uploaded.</p>
              )
            )}
            {!["CANCELLED", "RETURNED"].includes(order.status) && (
              <form action={paymentAction}>
                <input type="hidden" name="orderId" value={order.id} />
                {order.payment_status === "PAID" ? (
                  <button name="payment_status" value="UNPAID" className="btn btn-outline btn-sm w-full">Mark as unpaid</button>
                ) : (
                  <button name="payment_status" value="PAID" className="btn btn-sm w-full bg-emerald-600 text-white hover:bg-emerald-700">
                    {order.payment_method === "BANK" ? "Payment verified – mark as paid" : "Mark as paid"}
                  </button>
                )}
              </form>
            )}
          </div>

          <div className="card space-y-2 p-5 text-sm">
            <h2 className="flex items-center gap-2 font-semibold"><FileText size={16} /> Invoice</h2>
            {order.invoice_no ? (
              <>
                <p><b>{order.invoice_no}</b> · {formatDate(order.invoice_date, false)}</p>
                <Link href={`/dashboard/orders/${order.id}/invoice`} className="btn btn-primary btn-sm w-full">Open / download PDF</Link>
              </>
            ) : (
              <p className="text-slate-500">The invoice is generated automatically when you confirm this order.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
