import { notFound } from "next/navigation";
import { requireBusiness } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import LocalInvoiceView from "@/components/LocalInvoiceView";

export const metadata = { title: "Local Sale Invoice" };

export default async function LocalSaleInvoicePage({ params }) {
  const business = await requireBusiness();
  const { id } = await params;

  const sale = await queryOne(
    "SELECT * FROM local_movements WHERE id = ? AND business_id = ? AND type = 'SALE'",
    [Number(id), business.id]
  );
  if (!sale) notFound();

  const item = await queryOne("SELECT unit FROM local_items WHERE id = ?", [sale.item_id]);

  return (
    <LocalInvoiceView
      business={business}
      sale={sale}
      unit={item?.unit || "pcs"}
      backHref="/dashboard/local"
    />
  );
}
