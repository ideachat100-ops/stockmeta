"use client";

import { useState } from "react";
import { ShoppingBag, Plus, Minus, Check, AlertCircle } from "lucide-react";
import { useCart } from "../../StoreContext";
import { formatMoney, fileUrl } from "@/lib/utils";
import { getCategory } from "@/lib/categories";

function sortOptions(list, presets) {
  return [...list].sort((a, b) => {
    const ia = presets.indexOf(a), ib = presets.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.localeCompare(b);
  });
}

export default function ProductPicker({ product, variants, images, categoryId = "clothing" }) {
  const cat = getCategory(categoryId);
  const { addItem } = useCart();

  const colors = [...new Map(variants.map((v) => [v.color, { name: v.color, hex: v.color_hex }])).values()];
  const sizes = sortOptions([...new Set(variants.map((v) => v.size))], cat.option1Presets);

  const isMto = !!product.made_to_order;
  const firstAvail = (isMto ? variants[0] : variants.find((v) => v.stock > 0)) || variants[0];
  const [selectedColor, setSelectedColor] = useState(firstAvail?.color || colors[0]?.name || "");
  const [selectedSize, setSelectedSize] = useState(firstAvail?.size || sizes[0] || "");
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const [added, setAdded] = useState(false);

  const current = variants.find((v) => v.color === selectedColor && v.size === selectedSize);
  const stock = current ? (isMto ? 50 : current.stock) : 0;
  const totalStock = isMto ? 50 : variants.reduce((s, v) => s + v.stock, 0);

  const handleAdd = () => {
    if (!current || stock <= 0) return;
    addItem({
      productId: product.id,
      variantId: current.id,
      name: product.name,
      image: images[0] || null,
      size: current.size,
      color: current.color,
      price: product.selling_price,
      qty: Math.min(qty, stock),
      maxStock: stock,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* Gallery */}
      <div className="space-y-3">
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
          {images[activeImg] ? (
            <img src={fileUrl(images[activeImg])} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full place-items-center text-slate-300">No photo</div>
          )}
          {totalStock <= 0 && (
            <span className="absolute left-4 top-4 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold uppercase text-white shadow">
              Out of Stock
            </span>
          )}
        </div>
        {images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {images.map((img, i) => (
              <button
                key={img}
                type="button"
                onClick={() => setActiveImg(i)}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 ${activeImg === i ? "border-slate-900" : "border-transparent opacity-70"}`}
              >
                <img src={fileUrl(img)} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Details & Picker */}
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{product.name}</h1>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatMoney(product.selling_price)}</p>
          {product.description && (
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">{product.description}</p>
          )}
        </div>

        {/* Option 2 (Colour / Flavour / Shade) */}
        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">
            {cat.option2Singular}: <b>{selectedColor}</b>
          </p>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => {
              const hasStock = isMto || variants.some((v) => v.color === c.name && v.stock > 0);
              const active = selectedColor === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => {
                    setSelectedColor(c.name);
                    setQty(1);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition ${
                    active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
                  } ${!hasStock ? "opacity-50" : ""}`}
                >
                  <span className="h-3.5 w-3.5 rounded-full ring-1 ring-black/20" style={{ background: c.hex }} />
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Option 1 (Size / Model / Weight / Volume) */}
        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">
            {cat.option1Singular}: <b>{selectedSize}</b>
          </p>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => {
              const v = variants.find((x) => x.color === selectedColor && x.size === s);
              const out = !v || (!isMto && v.stock <= 0);
              const active = selectedSize === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSelectedSize(s);
                    setQty(1);
                  }}
                  className={`min-w-13 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white"
                      : out
                      ? "border-slate-200 bg-slate-50 text-slate-400 line-through"
                      : "border-slate-300 bg-white text-slate-800 hover:border-slate-400"
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        {/* Stock & Quantity */}
        <div className="space-y-3">
          {isMto && current ? (
            <p className="text-sm font-medium text-indigo-700">Available — {cat.madeToOrderBadge}</p>
          ) : stock > 0 ? (
            <p className="text-sm font-medium text-emerald-700">
              {stock <= 5 ? `Only ${stock} left in stock!` : `In stock (${stock} available)`}
            </p>
          ) : (
            <p className="flex items-center gap-1.5 text-sm font-semibold text-rose-600">
              <AlertCircle size={16} /> Out of Stock for {selectedColor} / {selectedSize}
            </p>
          )}

          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-xl border border-slate-300 bg-white">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={stock <= 0 || qty <= 1}
                className="p-3 text-slate-600 disabled:opacity-40"
              >
                <Minus size={16} />
              </button>
              <span className="w-10 text-center text-sm font-bold">{stock > 0 ? qty : 0}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(stock, q + 1))}
                disabled={stock <= 0 || qty >= stock}
                className="p-3 text-slate-600 disabled:opacity-40"
              >
                <Plus size={16} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={stock <= 0}
              className="btn btn-primary flex-1 py-3.5 text-base"
            >
              {added ? <Check size={18} /> : <ShoppingBag size={18} />}
              {stock <= 0 ? "Out of Stock" : added ? "Added to bag" : "Add to bag"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
