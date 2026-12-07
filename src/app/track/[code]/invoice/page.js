import { notFound } from "next/navigation";
import { queryOne } from "@/lib/db";
import { getOrderByCode, getOrderItems } from "@/lib/orders";
import InvoiceView from "@/components/InvoiceView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Invoice" };

export default async function PublicInvoicePage({ params }) {
  const { code } = await params;
  const order = await getOrderByCode(code);
  if (!order || !order.invoice_no) notFound();
  const business = await queryOne(
    "SELECT id, name, slug, tagline, logo, address, phone FROM businesses WHERE id = ?",
    [order.business_id]
  );
  if (!business) notFound();
  const items = await getOrderItems(order.id);
  return (
    <InvoiceView
      business={business}
      order={order}
      items={items}
      backHref={`/track/${order.code}`}
    />
  );
}
