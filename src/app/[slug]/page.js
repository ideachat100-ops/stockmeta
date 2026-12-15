import Link from "next/link";
import { Shirt } from "lucide-react";
import { queryOne, queryAll } from "@/lib/db";
import { formatMoney, fileUrl, parseImages } from "@/lib/utils";
import { getCategory } from "@/lib/categories";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const b = await queryOne("SELECT name, tagline FROM businesses WHERE slug = ?", [slug]);
  return b ? { title: b.name, description: b.tagline || `Shop ${b.name} online` } : { title: "Store" };
}

export default async function StorefrontPage({ params }) {
  const { slug } = await params;
  const business = await queryOne("SELECT id, name, slug, category, delivery_fee FROM businesses WHERE slug = ?", [slug]);
  const cat = getCategory(business.category);
  const products = await queryAll(
    "SELECT * FROM products WHERE business_id = ? AND active = 1 AND deleted = 0 ORDER BY id DESC",
    [business.id]
  );
  const variants = await queryAll(
    "SELECT v.* FROM variants v JOIN products p ON p.id = v.product_id WHERE p.business_id = ? AND p.active = 1 AND p.deleted = 0",
    [business.id]
  );

  const list = products.map((p) => {
    const pv = variants.filter((v) => v.product_id === p.id);
    const totalStock = pv.reduce((s, v) => s + v.stock, 0);
    const colors = [...new Map(pv.map((v) => [v.color, v.color_hex])).entries()];
    const sizes = [...new Set(pv.filter((v) => p.made_to_order || v.stock > 0).map((v) => v.size))];
    return { ...p, image: parseImages(p.images)[0], totalStock, colors, sizes };
  });

  if (list.length === 0) {
    return (
      <div className="card flex flex-col items-center gap-3 p-14 text-center text-slate-400">
        <Shirt size={44} />
        <p className="text-base font-semibold text-slate-600">No designs available yet</p>
        <p className="text-sm">Check back soon!</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold sm:text-2xl">{cat.storefrontHeading} ({list.length})</h1>
        <p className="text-xs text-slate-500">Islandwide delivery: {formatMoney(business.delivery_fee)}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {list.map((p) => {
          const out = !p.made_to_order && p.totalStock <= 0;
          return (
            <Link key={p.id} href={`/${business.slug}/p/${p.id}`} className="card group overflow-hidden transition hover:shadow-md">
              <div className="relative aspect-square overflow-hidden bg-slate-100">
                {p.image ? (
                  <img
                    src={fileUrl(p.image)}
                    alt={p.name}
                    className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${out ? "opacity-60 grayscale-[35%]" : ""}`}
                  />
                ) : (
                  <Shirt size={44} className="m-auto mt-16 text-slate-300" />
                )}
                {out && (
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow">
                    Out of Stock
                  </span>
                )}
              </div>
              <div className="p-3 sm:p-4">
                <h2 className="truncate text-sm font-semibold text-slate-900 sm:text-base">{p.name}</h2>
                <p className="mt-1 text-sm font-bold text-slate-900 sm:text-base">{formatMoney(p.selling_price)}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex -space-x-1">
                    {p.colors.slice(0, 5).map(([name, hex]) => (
                      <span key={name} title={name} className="h-4 w-4 rounded-full ring-2 ring-white" style={{ background: hex }} />
                    ))}
                  </div>
                  {!out && p.sizes.length > 0 && (
                    <span className="truncate text-[11px] text-slate-500">{p.sizes.join(" · ")}</span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
