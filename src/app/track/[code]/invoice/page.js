import { notFound } from "next/navigation";
import { db, plain } from "@/lib/db";
import { getOrderByCode, getOrderItems } from "@/lib/orders";
import InvoiceView from "@/components/InvoiceView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Invoice" };

export default async function PublicInvoicePage({ params }) {
  const { code } = await params;
  const order = getOrderByCode(code);
  if (!order || !order.invoice_no) notFound();
  const business = plain(
    db.prepare("SELECT id, name, slug, tagline, logo, address, phone FROM businesses WHERE id = ?").get(order.business_id)
  );
  if (!business) notFound();
  const items = getOrderItems(order.id);
  return (
    <InvoiceView
      business={business}
      order={order}
      items={items}
      backHref={`/track/${order.code}`}
    />
  );
}
