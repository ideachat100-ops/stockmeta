import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { queryOne, queryAll } from "@/lib/db";
import { parseImages } from "@/lib/utils";
import ProductForm from "../ProductForm";
import { updateProduct, deleteProduct } from "../actions";
import ConfirmButton from "@/components/ConfirmButton";

export const metadata = { title: "Edit design" };

export default async function EditProductPage({ params }) {
  const business = await requireBusiness();
  const { id } = await params;
  const product = await queryOne("SELECT * FROM products WHERE id = ? AND business_id = ? AND deleted = 0", [Number(id), business.id]);
  if (!product) notFound();
  const variants = await queryAll("SELECT * FROM variants WHERE product_id = ? ORDER BY id", [product.id]);
  product.imagesList = parseImages(product.images);

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/dashboard/products" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft size={16} /> Products
      </Link>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Edit design</h1>
        <form action={deleteProduct}>
          <input type="hidden" name="id" value={product.id} />
          <ConfirmButton message="Delete this design? It will be removed from your storefront. Past orders are kept." className="btn btn-outline text-rose-600">
            <Trash2 size={16} /> Delete
          </ConfirmButton>
        </form>
      </div>
      <ProductForm action={updateProduct.bind(null, product.id)} product={product} variants={variants} categoryId={business.category} />
    </div>
  );
}
