import Link from "next/link";
import { CheckCircle2, FileText, MessageCircle, Shirt, ArrowLeft, Search } from "lucide-react";
import { queryOne } from "@/lib/db";
import { getOrderByCode, getOrderItems, getOrderHistory } from "@/lib/orders";
import { formatMoney, formatDate, fileUrl, waLink, STATUS_META } from "@/lib/utils";
import StatusBadge, { PaymentBadge } from "@/components/StatusBadge";
import OrderStepper from "@/components/OrderStepper";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order Tracking" };

export default async function TrackOrderPage({ params, searchParams }) {
  const { code } = await params;
  const sp = await searchParams;
  const order = await getOrderByCode(decodeURIComponent(code));

  if (!order) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <div className="card w-full max-w-md space-y-4 p-8 text-center">
          <Search size={36} className="mx-auto text-slate-300" />
          <h1 className="text-xl font-bold">Order not found</h1>
          <p className="text-sm text-slate-500">
            We couldn&apos;t find an order with code <span className="font-mono font-semibold">{code}</span>.
          </p>
          <Link href="/track" className="btn btn-primary w-full">Try another Order ID</Link>
        </div>
      </div>
    );
  }

  const business = await queryOne("SELECT id, name, slug, logo, phone, whatsapp FROM businesses WHERE id = ?", [order.business_id]);
  const items = await getOrderItems(order.id);
  const history = (await getOrderHistory(order.id)).reverse();
  const waTarget = business?.whatsapp || business?.phone;

  return (
    <div className="min-h-screen bg-slate-50 pb-14">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link href={`/${business.slug}`} className="flex items-center gap-2.5">
            {business.logo ? (
              <img src={fileUrl(business.logo)} alt="" className="h-9 w-9 rounded-xl object-cover ring-1 ring-slate-200" />
            ) : (
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-900 text-white"><Shirt size={18} /></span>
            )}
            <span className="font-bold">{business.name}</span>
          </Link>
          <Link href="/track" className="btn btn-outline btn-sm">Track another</Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-5 px-4 pt-6">
        {sp?.placed && (
          <div className="card flex items-start gap-3 border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
            <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" />
            <div className="text-sm">
              <p className="font-bold">Order placed successfully!</p>
              <p>Save your Order ID <b className="font-mono">{order.code}</b> to track your parcel anytime.</p>
            </div>
          </div>
        )}

        <div className="card space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-400">Order ID</p>
              <h1 className="font-mono text-2xl font-extrabold">{order.code}</h1>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <StatusBadge status={order.status} />
              <PaymentBadge order={order} />
            </div>
          </div>

          <OrderStepper status={order.status} />

          <div className="flex flex-wrap gap-2 pt-1">
            {order.invoice_no && (
              <Link href={`/track/${order.code}/invoice`} className="btn btn-primary btn-sm">
                <FileText size={14} /> View / Download Invoice ({order.invoice_no})
              </Link>
            )}
            {waTarget && (
              <a
                href={waLink(waTarget, `Hi ${business.name}, I'm checking on my order ${order.code}.`)}
                target="_blank"
                rel="noreferrer"
                className="btn btn-whatsapp btn-sm"
              >
                <MessageCircle size={14} /> Message seller on WhatsApp
              </a>
            )}
            <Link href={`/${business.slug}`} className="btn btn-outline btn-sm sm:ml-auto">
              <ArrowLeft size={14} /> Back to shop
            </Link>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="card p-5">
            <h2 className="mb-3 font-semibold">Items</h2>
            <ul className="divide-y divide-slate-100">
              {items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    {it.image ? <img src={fileUrl(it.image)} alt="" className="h-full w-full object-cover" /> : <Shirt className="m-auto mt-3 text-slate-300" size={20} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{it.product_name}</p>
                    <p className="text-xs text-slate-500">{it.size} · {it.color} × {it.qty}</p>
                  </div>
                  <span className="font-semibold">{formatMoney(it.unit_price * it.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatMoney(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Delivery fee</dt><dd>{formatMoney(order.delivery_fee)}</dd></div>
              <div className="flex justify-between font-bold"><dt>Total</dt><dd>{formatMoney(order.total)}</dd></div>
            </dl>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 font-semibold">Updates</h2>
            <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
              {history.map((h) => (
                <li key={h.id} className="relative">
                  <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                  <p className="text-sm font-medium">{STATUS_META[h.status]?.label || h.status}</p>
                  {h.note && <p className="text-xs text-slate-600">{h.note}</p>}
                  <p className="text-xs text-slate-400">{formatDate(h.created_at)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </main>
    </div>
  );
}
