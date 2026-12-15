import Link from "next/link";
import { Plus, Pencil, Eye, EyeOff, Shirt, AlertTriangle, Minus } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { queryAll } from "@/lib/db";
import { formatMoney, fileUrl, parseImages, LOW_STOCK_THRESHOLD, DEFAULT_SIZES } from "@/lib/utils";
import { getCategory } from "@/lib/categories";
import { toggleProduct, adjustStock } from "./actions";

export const metadata = { title: "Products & Stock" };

const sizeIndex = (s) => (DEFAULT_SIZES.indexOf(s) === -1 ? 99 : DEFAULT_SIZES.indexOf(s));

export default async function ProductsPage({ searchParams }) {
  const business = await requireBusiness();
  const cat = getCategory(business.category);
  const sp = await searchParams;
  const q = String(sp?.q || "").trim();
  const filter = sp?.filter || "all";

  const products = await queryAll(
    `SELECT * FROM products WHERE business_id = ? AND deleted = 0 ${q ? "AND name LIKE ?" : ""} ORDER BY id DESC`,
    q ? [business.id, `%${q}%`] : [business.id]
  );
  const allVariants = await queryAll(
    `SELECT v.* FROM variants v JOIN products p ON p.id = v.product_id WHERE p.business_id = ? AND p.deleted = 0`,
    [business.id]
  );
  let list = products.map((p) => {
    const variants = allVariants
      .filter((v) => v.product_id === p.id)
      .sort((a, b) => a.color.localeCompare(b.color) || sizeIndex(a.size) - sizeIndex(b.size));
    const total = variants.reduce((s, v) => s + v.stock, 0);
    const low = p.made_to_order ? 0 : variants.filter((v) => v.stock < LOW_STOCK_THRESHOLD).length;
    return { ...p, image: parseImages(p.images)[0], variants, total, low };
  });
  if (filter === "low") list = list.filter((p) => !p.made_to_order && p.low > 0);
  if (filter === "out") list = list.filter((p) => !p.made_to_order && p.total === 0);
  if (filter === "hidden") list = list.filter((p) => !p.active);

  const tabs = [
    ["all", "All"],
    ["low", "Low stock"],
    ["out", "Out of stock"],
    ["hidden", "Hidden"],
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Products & Stock</h1>
          <p className="text-sm text-slate-500">{products.length} designs · stock tracked per size & colour</p>
        </div>
        <Link href="/dashboard/products/new" className="btn btn-primary"><Plus size={16} /> Add design</Link>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-200/60 p-1">
          {tabs.map(([key, label]) => (
            <Link key={key} href={`/dashboard/products?filter=${key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${filter === key ? "bg-white shadow-sm" : "text-slate-600"}`}>
              {label}
            </Link>
          ))}
        </div>
        <form className="sm:ml-auto sm:w-64">
          <input type="hidden" name="filter" value={filter} />
          <input className="input" name="q" defaultValue={q} placeholder="Search designs…" />
        </form>
      </div>

      {list.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-12 text-center">
          <Shirt size={40} className="text-slate-300" />
          <p className="text-slate-500">{products.length ? "No designs match this filter." : "No designs yet. Add your first T-shirt design!"}</p>
          {!products.length && <Link href="/dashboard/products/new" className="btn btn-primary"><Plus size={16} /> Add design</Link>}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => (
            <div key={p.id} className={`card overflow-hidden ${sp?.saved == p.id ? "ring-2 ring-emerald-400" : ""}`}>
              <div className="flex gap-4 p-4">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                  {p.image ? <img src={fileUrl(p.image)} alt="" className="h-full w-full object-cover" /> : <Shirt className="m-auto mt-8 text-slate-300" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate font-semibold">{p.name}</h3>
                    {!p.active && <span className="badge bg-slate-100 text-slate-600 ring-slate-200">Hidden</span>}
                  </div>
                  <p className="mt-1 text-sm"><b>{formatMoney(p.selling_price)}</b> <span className="text-xs text-slate-400">cost {formatMoney(p.cost_price)}</span></p>
                  <p className="text-xs text-emerald-700">Profit {formatMoney(p.selling_price - p.cost_price)} / pc</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {p.made_to_order ? (
                      <span className="badge bg-indigo-50 text-indigo-700 ring-indigo-200">{cat.madeToOrderBadge}</span>
                    ) : (
                      <>
                        <span className={`badge ${p.total === 0 ? "bg-rose-100 text-rose-700 ring-rose-200" : "bg-slate-100 text-slate-700 ring-slate-200"}`}>
                          {p.total === 0 ? "Out of stock" : `${p.total} pcs`}
                        </span>
                        {p.low > 0 && p.total > 0 && (
                          <span className="badge bg-amber-100 text-amber-800 ring-amber-200"><AlertTriangle size={11} /> {p.low} low</span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              <details className="group border-t border-slate-100">
                <summary className="cursor-pointer list-none px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">
                  <span className="group-open:hidden">▸ Stock by size & colour ({p.variants.length})</span>
                  <span className="hidden group-open:inline">▾ Stock by size & colour</span>
                </summary>
                <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto px-4 pb-3">
                  {p.variants.map((v) => (
                    <li key={v.id} className="flex items-center gap-2 py-1.5 text-sm">
                      <span className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/15" style={{ background: v.color_hex }} />
                      <span className="flex-1 truncate">{v.color} · <b>{v.size}</b></span>
                      <form action={adjustStock}>
                        <input type="hidden" name="variantId" value={v.id} />
                        <button name="delta" value="-1" className="btn btn-outline btn-sm px-2" disabled={v.stock <= 0} title="Remove 1"><Minus size={12} /></button>
                      </form>
                      <span className={`w-10 text-center font-semibold ${v.stock <= 0 ? "text-rose-600" : v.stock < LOW_STOCK_THRESHOLD ? "text-amber-600" : ""}`}>{v.stock}</span>
                      <form action={adjustStock} className="flex gap-1">
                        <input type="hidden" name="variantId" value={v.id} />
                        <button name="delta" value="1" className="btn btn-outline btn-sm px-2" title="Add 1"><Plus size={12} /></button>
                        <button name="delta" value="10" className="btn btn-outline btn-sm px-2" title="Add 10">+10</button>
                      </form>
                    </li>
                  ))}
                </ul>
              </details>

              <div className="flex border-t border-slate-100">
                <Link href={`/dashboard/products/${p.id}`} className="flex flex-1 items-center justify-center gap-1.5 py-2.5 text-sm font-medium hover:bg-slate-50">
                  <Pencil size={14} /> Edit
                </Link>
                <form action={toggleProduct} className="flex flex-1 border-l border-slate-100">
                  <input type="hidden" name="id" value={p.id} />
                  <button className="flex flex-1 items-center justify-center gap-1.5 py-2.5 text-sm font-medium hover:bg-slate-50">
                    {p.active ? <><EyeOff size={14} /> Hide</> : <><Eye size={14} /> Show</>}
                  </button>
                </form>
                <a href={`/${business.slug}/p/${p.id}`} target="_blank" className="flex flex-1 items-center justify-center gap-1.5 border-l border-slate-100 py-2.5 text-sm font-medium hover:bg-slate-50">
                  View
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
