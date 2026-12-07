import { notFound } from "next/navigation";
import { requireBusiness } from "@/lib/auth";
import { getOwnerOrder, getOrderItems } from "@/lib/orders";
import InvoiceView from "@/components/InvoiceView";

export const metadata = { title: "Invoice" };

export default async function OwnerInvoicePage({ params }) {
  const business = await requireBusiness();
  const { id } = await params;
  const order = await getOwnerOrder(business.id, Number(id));
  if (!order || !order.invoice_no) notFound();
  const items = await getOrderItems(order.id);
  return (
    <InvoiceView
      business={business}
      order={order}
      items={items}
      backHref={`/dashboard/orders/${order.id}`}
    />
  );
}
