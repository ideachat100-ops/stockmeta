import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db, plain, plainAll } from "@/lib/db";
import { parseImages } from "@/lib/utils";
import ProductPicker from "./ProductPicker";

export default async function StoreProductPage({ params }) {
  const { slug, id } = await params;
  const business = plain(db.prepare("SELECT id, name, slug FROM businesses WHERE slug = ?").get(slug));
  if (!business) notFound();

  const product = plain(
    db
      .prepare("SELECT * FROM products WHERE id = ? AND business_id = ? AND active = 1 AND deleted = 0")
      .get(Number(id), business.id)
  );
  if (!product) notFound();

  const variants = plainAll(db.prepare("SELECT * FROM variants WHERE product_id = ? ORDER BY id").all(product.id));
  const images = parseImages(product.images);

  return (
    <div className="space-y-5">
      <Link href={`/${business.slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft size={16} /> Back to {business.name}
      </Link>
      <ProductPicker product={product} variants={variants} images={images} />
    </div>
  );
}
