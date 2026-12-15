import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { getSubscriptionInfo } from "@/lib/subscription";
import ProductForm from "../ProductForm";
import { createProduct } from "../actions";

export const metadata = { title: "Add design" };

export default async function NewProductPage() {
  const business = await requireBusiness();
  const sub = getSubscriptionInfo(business);
  if (!sub.active) redirect("/dashboard/subscription?gate=1");
  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/dashboard/products" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft size={16} /> Products
      </Link>
      <h1 className="mb-6 text-2xl font-bold">Add a new product</h1>
      <ProductForm action={createProduct} categoryId={business.category} />
    </div>
  );
}
