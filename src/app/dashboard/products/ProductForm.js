"use client";

import { useActionState, useMemo, useState } from "react";
import { Plus, Trash2, X, ImagePlus } from "lucide-react";
import SubmitButton from "@/components/SubmitButton";
import { formatMoney, fileUrl, LOW_STOCK_THRESHOLD } from "@/lib/utils";
import { getCategory } from "@/lib/categories";

function sortOptions(list, presets) {
  return [...list].sort((a, b) => {
    const ia = presets.indexOf(a), ib = presets.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.localeCompare(b);
  });
}

export default function ProductForm({ action, product, variants = [], categoryId = "clothing" }) {
  const cat = getCategory(categoryId);
  const [state, formAction] = useActionState(action, null);

  const initialSizes = variants.length ? sortOptions([...new Set(variants.map((v) => v.size))], cat.option1Presets) : cat.option1Default;
  const initialColors = variants.length
    ? [...new Map(variants.map((v) => [v.color, { name: v.color, hex: v.color_hex || "#111827" }])).values()]
    : cat.option2Default;
  const initialStock = {};
  for (const v of variants) initialStock[`${v.size}|${v.color}`] = v.stock;

  const [sizes, setSizes] = useState(initialSizes);
  const [colors, setColors] = useState(initialColors);
  const [stock, setStock] = useState(initialStock);
  const [customSize, setCustomSize] = useState("");
  const [price, setPrice] = useState(product?.selling_price ?? "");
  const [cost, setCost] = useState(product?.cost_price ?? "");
  const [keepImages, setKeepImages] = useState(product?.imagesList || []);
  const [previews, setPreviews] = useState([]);
  const [madeToOrder, setMadeToOrder] = useState(product ? !!product.made_to_order : !!cat.madeToOrderDefault);

  const allSizes = sortOptions([...new Set([...cat.option1Presets, ...sizes])], cat.option1Presets);

  const variantsJson = useMemo(() => {
    const out = [];
    for (const c of colors) {
      if (!c.name.trim()) continue;
      for (const s of sizes) out.push({ size: s, color: c.name.trim(), color_hex: c.hex, stock: Number(stock[`${s}|${c.name.trim()}`] || 0) });
    }
    return JSON.stringify(out);
  }, [sizes, colors, stock]);

  const totalUnits = JSON.parse(variantsJson).reduce((s, v) => s + v.stock, 0);
  const profit = Number(price || 0) - Number(cost || 0);
  const margin = Number(price) > 0 ? Math.round((profit / Number(price)) * 100) : 0;

  const toggleSize = (s) => setSizes((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : sortOptions([...cur, s], cat.option1Presets)));
  const addCustomSize = () => {
    const s = customSize.trim();
    if (s && !sizes.includes(s)) setSizes(sortOptions([...sizes, s], cat.option1Presets));
    setCustomSize("");
  };
  const renameColor = (i, name) => {
    const old = colors[i].name.trim();
    const next = [...colors];
    next[i] = { ...next[i], name };
    setColors(next);
    // carry stock values over to the new colour name
    setStock((st) => {
      const copy = { ...st };
      for (const s of sizes) {
        const v = copy[`${s}|${old}`];
        if (v !== undefined) {
          delete copy[`${s}|${old}`];
          copy[`${s}|${name.trim()}`] = v;
        }
      }
      return copy;
    });
  };
  const addColor = (preset) => {
    const p = preset || { name: "", hex: "#6366f1" };
    if (preset && colors.some((c) => c.name.toLowerCase() === p.name.toLowerCase())) return;
    setColors([...colors, p]);
  };

  return (
    <form action={formAction} className="grid gap-6 lg:grid-cols-3">
      <input type="hidden" name="variants" value={variantsJson} />
      {keepImages.map((img) => (
        <input key={img} type="hidden" name="keepImages" value={img} />
      ))}

      <div className="space-y-6 lg:col-span-2">
        <section className="card space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Product details</h2>
            <span className="badge bg-slate-100 text-slate-600 ring-slate-200">{cat.name}</span>
          </div>
          <div>
            <label className="label" htmlFor="name">Product name</label>
            <input className="input" id="name" name="name" defaultValue={product?.name} placeholder={cat.productNamePlaceholder} required />
          </div>
          <div>
            <label className="label" htmlFor="description">Description</label>
            <textarea className="input min-h-28" id="description" name="description" defaultValue={product?.description} placeholder={cat.descriptionPlaceholder} />
          </div>
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="font-semibold">Photos</h2>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {keepImages.map((img) => (
              <div key={img} className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200">
                <img src={fileUrl(img)} alt="" className="h-full w-full object-cover" />
                <button type="button" onClick={() => setKeepImages(keepImages.filter((x) => x !== img))}
                  className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white" title="Remove photo">
                  <X size={14} />
                </button>
              </div>
            ))}
            {previews.map((src) => (
              <div key={src} className="relative aspect-square overflow-hidden rounded-xl border-2 border-dashed border-indigo-300">
                <img src={src} alt="" className="h-full w-full object-cover" />
                <span className="absolute bottom-1 left-1 rounded bg-indigo-600 px-1.5 text-[10px] font-bold text-white">NEW</span>
              </div>
            ))}
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 text-xs text-slate-500 hover:border-slate-400 hover:bg-slate-50">
              <ImagePlus size={22} /> Add photos
              <input type="file" name="images" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="sr-only"
                onChange={(e) => setPreviews([...e.target.files].map((f) => URL.createObjectURL(f)))} />
            </label>
          </div>
          <p className="text-xs text-slate-400">JPG, PNG or WEBP · max 5MB each · the first photo is the cover image.</p>
        </section>

        <section className="card space-y-5 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">{cat.option1Label}, {cat.option2Label.toLowerCase()} & stock</h2>
            <span className="text-sm text-slate-500">
              {madeToOrder ? `${cat.madeToOrderBadge} (Unlimited)` : `${totalUnits} pcs total`}
            </span>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5">
            <input
              type="checkbox"
              name="made_to_order"
              checked={madeToOrder}
              onChange={(e) => setMadeToOrder(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-indigo-600"
            />
            <div className="text-sm">
              <p className="font-semibold text-indigo-950">{cat.madeToOrderLabel}</p>
              <p className="text-xs text-indigo-800/80">{cat.madeToOrderHint}</p>
            </div>
          </label>

          <div>
            <p className="label">{cat.option1Label}</p>
            <div className="flex flex-wrap gap-2">
              {allSizes.map((s) => (
                <button key={s} type="button" onClick={() => toggleSize(s)}
                  className={`min-w-12 rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${
                    sizes.includes(s) ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"
                  }`}>
                  {s}
                </button>
              ))}
              <div className="flex">
                <input className="input w-32 rounded-r-none py-1.5" placeholder={cat.option1Placeholder} value={customSize}
                  onChange={(e) => setCustomSize(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustomSize(); } }} />
                <button type="button" onClick={addCustomSize} className="btn btn-outline rounded-l-none border-l-0 px-2 py-1.5"><Plus size={16} /></button>
              </div>
            </div>
          </div>

          <div>
            <p className="label">{cat.option2Label}</p>
            <div className="space-y-2">
              {colors.map((c, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input type="color" value={c.hex} onChange={(e) => { const n = [...colors]; n[i] = { ...n[i], hex: e.target.value }; setColors(n); }}
                    className="h-10 w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-1" />
                  <input className="input" value={c.name} placeholder={cat.option2Placeholder} onChange={(e) => renameColor(i, e.target.value)} />
                  <button type="button" disabled={colors.length === 1} onClick={() => setColors(colors.filter((_, j) => j !== i))}
                    className="btn btn-outline px-2.5" title="Remove"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {cat.option2Presets.filter((p) => !colors.some((c) => c.name.toLowerCase() === p.name.toLowerCase())).map((p) => (
                <button key={p.name} type="button" onClick={() => addColor(p)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs hover:bg-slate-50">
                  <span className="h-3 w-3 rounded-full ring-1 ring-black/15" style={{ background: p.hex }} /> {p.name}
                </button>
              ))}
              <button type="button" onClick={() => addColor()} className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-xs text-slate-600">
                <Plus size={12} /> Custom {cat.option2Singular.toLowerCase()}
              </button>
            </div>
          </div>

          {sizes.length > 0 && colors.some((c) => c.name.trim()) && (
            madeToOrder ? (
              <div className="rounded-xl border border-dashed border-indigo-300 bg-indigo-50/40 p-4 text-center text-sm text-indigo-900">
                Stock quantity is unlimited because <b>{cat.madeToOrderBadge}</b> is enabled. Customers can order any selected {cat.option1Singular.toLowerCase()} & {cat.option2Singular.toLowerCase()} anytime.
              </div>
            ) : (
            <div>
              <p className="label">Stock quantity per variant</p>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">{cat.option2Singular} \ {cat.option1Singular}</th>
                      {sizes.map((s) => <th key={s} className="px-2 py-2 font-semibold text-slate-700">{s}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {colors.filter((c) => c.name.trim()).map((c) => (
                      <tr key={c.name} className="border-t border-slate-100">
                        <td className="whitespace-nowrap px-3 py-2 font-medium">
                          <span className="mr-2 inline-block h-3 w-3 rounded-full align-middle ring-1 ring-black/15" style={{ background: c.hex }} />
                          {c.name}
                        </td>
                        {sizes.map((s) => {
                          const key = `${s}|${c.name.trim()}`;
                          const val = stock[key] ?? 0;
                          return (
                            <td key={s} className="px-1.5 py-1.5">
                              <input type="number" min={0} inputMode="numeric" value={val}
                                onChange={(e) => setStock({ ...stock, [key]: Math.max(0, parseInt(e.target.value || "0", 10)) })}
                                className={`input w-16 px-2 py-1.5 text-center ${val <= 0 ? "border-rose-300 bg-rose-50" : val < LOW_STOCK_THRESHOLD ? "border-amber-300 bg-amber-50" : ""}`} />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-slate-400">Red = out of stock, amber = low stock (below {LOW_STOCK_THRESHOLD}).</p>
            </div>
            )
          )}
        </section>
      </div>

      <div className="space-y-6">
        <section className="card space-y-4 p-5 lg:sticky lg:top-8">
          <h2 className="font-semibold">Pricing</h2>
          <div>
            <label className="label" htmlFor="selling_price">Selling price (Rs.)</label>
            <input className="input" id="selling_price" name="selling_price" type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
          </div>
          <div>
            <label className="label" htmlFor="cost_price">Cost price (Rs.)</label>
            <input className="input" id="cost_price" name="cost_price" type="number" min={0} step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} required />
            <p className="mt-1 text-xs text-slate-400">Blank T-shirt + printing + packaging. Only you can see this.</p>
          </div>
          <div className={`rounded-xl p-3 text-sm ${profit >= 0 ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>
            Profit per piece: <b>{formatMoney(profit)}</b> {Number(price) > 0 && <span>({margin}% margin)</span>}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="active" defaultChecked={product ? !!product.active : true} className="h-4 w-4 rounded" />
            Show on storefront
          </label>
          {state?.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
          <SubmitButton className="btn btn-primary w-full py-3" pendingText="Saving…">
            {product ? "Save changes" : "Add design"}
          </SubmitButton>
        </section>
      </div>
    </form>
  );
}
