import { notFound } from "next/navigation";
import { queryOne } from "@/lib/db";
import LocalInvoiceView from "@/components/LocalInvoiceView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Invoice" };

export default async function PublicLocalInvoicePage({ params }) {
  const { code } = await params;
  const shareCode = String(code || "").trim().toUpperCase();

  const sale = await queryOne(
    "SELECT * FROM local_movements WHERE share_code = ? AND type = 'SALE'",
    [shareCode]
  );
  if (!sale) notFound();

  const business = await queryOne(
    "SELECT id, name, slug, tagline, logo, address, phone FROM businesses WHERE id = ?",
    [sale.business_id]
  );
  if (!business) notFound();

  const item = await queryOne("SELECT unit FROM local_items WHERE id = ?", [sale.item_id]);

  return (
    <LocalInvoiceView
      business={business}
      sale={sale}
      unit={item?.unit || "pcs"}
      backHref={`/${business.slug}`}
    />
  );
}
