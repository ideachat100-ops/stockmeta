"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, X, Plus, Minus, Trash2, ArrowRight, Shirt } from "lucide-react";
import { formatMoney, fileUrl } from "@/lib/utils";

const CartCtx = createContext(null);

export function useCart() {
  return useContext(CartCtx);
}

export function StoreProvider({ business, children }) {
  const storageKey = `sm_cart_${business.slug}`;
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(saved)) setItems(saved);
    } catch {
      // ignore
    }
    setHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated, storageKey]);

  const addItem = (item) => {
    setItems((cur) => {
      const idx = cur.findIndex((x) => x.variantId === item.variantId);
      if (idx >= 0) {
        const next = [...cur];
        const qty = Math.min(item.maxStock || 50, next[idx].qty + item.qty);
        next[idx] = { ...next[idx], qty, maxStock: item.maxStock };
        return next;
      }
      return [...cur, item];
    });
    setOpen(true);
  };

  const updateQty = (variantId, qty) => {
    setItems((cur) =>
      qty <= 0
        ? cur.filter((x) => x.variantId !== variantId)
        : cur.map((x) => (x.variantId === variantId ? { ...x, qty: Math.min(x.maxStock || 50, qty) } : x))
    );
  };

  const clearCart = () => setItems([]);

  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);

  return (
    <CartCtx.Provider value={{ items, count, subtotal, addItem, updateQty, clearCart, open, setOpen }}>
      {children}

      {/* Floating / Drawer Cart */}
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs" onClick={() => setOpen(false)}>
          <div
            className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="flex items-center gap-2 font-bold">
                <ShoppingBag size={18} /> Your bag ({count})
              </h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-slate-400">
                <ShoppingBag size={40} />
                <p className="text-sm">Your bag is empty. Pick a T-shirt design to get started.</p>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto px-5">
                  {items.map((it) => (
                    <li key={it.variantId} className="flex gap-3 py-4">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                        {it.image ? <img src={fileUrl(it.image)} alt="" className="h-full w-full object-cover" /> : <Shirt className="m-auto mt-5 text-slate-300" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{it.name}</p>
                        <p className="text-xs text-slate-500">{it.size} · {it.color}</p>
                        <p className="mt-1 text-sm font-bold">{formatMoney(it.price * it.qty)}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <button type="button" onClick={() => updateQty(it.variantId, it.qty - 1)} className="btn btn-outline btn-sm px-2">
                            <Minus size={12} />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold">{it.qty}</span>
                          <button type="button" onClick={() => updateQty(it.variantId, it.qty + 1)} disabled={it.qty >= (it.maxStock || 50)} className="btn btn-outline btn-sm px-2">
                            <Plus size={12} />
                          </button>
                          <button type="button" onClick={() => updateQty(it.variantId, 0)} className="ml-auto text-slate-400 hover:text-rose-600">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-slate-200 bg-slate-50 p-5 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Subtotal</span>
                    <span className="font-semibold">{formatMoney(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Delivery fee</span>
                    <span className="font-semibold">{formatMoney(business.delivery_fee)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold">
                    <span>Total</span>
                    <span>{formatMoney(subtotal + Number(business.delivery_fee || 0))}</span>
                  </div>
                  <Link
                    href={`/${business.slug}/checkout`}
                    onClick={() => setOpen(false)}
                    className="btn btn-primary w-full py-3"
                  >
                    Proceed to checkout <ArrowRight size={16} />
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </CartCtx.Provider>
  );
}

export function CartButton() {
  const { count, setOpen } = useCart();
  return (
    <button type="button" onClick={() => setOpen(true)} className="btn btn-primary btn-sm relative">
      <ShoppingBag size={15} />
      <span>Bag</span>
      {count > 0 && (
        <span className="rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-amber-950">{count}</span>
      )}
    </button>
  );
}
