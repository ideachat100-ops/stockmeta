"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Minus,
  ShoppingCart,
  Pencil,
  Trash2,
  X,
  Search,
  AlertTriangle,
  MapPin,
  FileSpreadsheet,
  ClipboardList,
  Package,
} from "lucide-react";
import SubmitButton from "@/components/SubmitButton";
import ConfirmButton from "@/components/ConfirmButton";
import { formatMoney } from "@/lib/utils";
import { saveLocalItemAction, deleteLocalItemAction, recordLocalMovementAction } from "./actions";

const UNITS = ["pcs", "kg", "g", "L", "ml", "box", "pack", "roll", "bottle", "pair", "set"];

export default function LocalBoard({ items, stats }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all"); // all | low | out
  const [groupFilter, setGroupFilter] = useState("ALL");

  const [itemModal, setItemModal] = useState(null); // null | {} (new) | item (edit)
  const [moveModal, setMoveModal] = useState(null); // null | { item, type: 'IN' | 'OUT' | 'SALE' }

  const [itemState, itemFormAction] = useActionState(async (prev, fd) => {
    const res = await saveLocalItemAction(prev, fd);
    if (res?.ok) setItemModal(null);
    return res;
  }, null);

  const [moveState, moveFormAction] = useActionState(async (prev, fd) => {
    const res = await recordLocalMovementAction(prev, fd);
    if (res?.ok) {
      setMoveModal(null);
      if (res.saleId) {
        router.push(`/dashboard/local/invoice/${res.saleId}`);
      }
    }
    return res;
  }, null);

  const groups = [...new Set(items.map((i) => i.group_name).filter(Boolean))].sort();

  const filtered = items.filter((it) => {
    if (filter === "low" && !(it.stock > 0 && it.stock <= it.min_stock)) return false;
    if (filter === "out" && it.stock > 0) return false;
    if (groupFilter !== "ALL" && it.group_name !== groupFilter) return false;
    if (q) {
      const s = q.toLowerCase();
      return (
        it.name.toLowerCase().includes(s) ||
        (it.sku || "").toLowerCase().includes(s) ||
        (it.supplier || "").toLowerCase().includes(s) ||
        (it.location || "").toLowerCase().includes(s)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Local Stock (Offline / Warehouse)</h1>
          <p className="text-sm text-slate-500">
            Manage physical shop items, raw materials, and walk-in sales without publishing them online.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/export/local?type=items&format=xls" className="btn btn-outline">
            <FileSpreadsheet size={16} /> Export Excel
          </a>
          <Link href="/dashboard/local/history" className="btn btn-outline">
            <ClipboardList size={16} /> Stock Log
          </Link>
          <button type="button" onClick={() => setItemModal({})} className="btn btn-primary">
            <Plus size={16} /> Add local item
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs text-slate-500">Local Items</p>
          <p className="mt-1 text-2xl font-bold">{items.length}</p>
          <p className="text-xs text-slate-400">{stats.totalUnits} total units</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">Stock Value (Cost)</p>
          <p className="mt-1 text-xl font-bold text-indigo-700 sm:text-2xl">{formatMoney(stats.stockCostValue)}</p>
          <p className="text-xs text-slate-400">Retail: {formatMoney(stats.stockRetailValue)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">Offline Sales Revenue</p>
          <p className="mt-1 text-xl font-bold text-emerald-700 sm:text-2xl">{formatMoney(stats.salesRevenue)}</p>
          <p className="text-xs text-slate-400">Profit: {formatMoney(stats.salesProfit)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">Low / Out of Stock</p>
          <p className={`mt-1 text-2xl font-bold ${stats.lowOrOut > 0 ? "text-amber-600" : "text-slate-900"}`}>
            {stats.lowOrOut}
          </p>
          <p className="text-xs text-slate-400">Below min threshold</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex gap-1 rounded-xl bg-slate-200/60 p-1">
          {[
            ["all", "All"],
            ["low", "Low stock"],
            ["out", "Out of stock"],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${filter === k ? "bg-white shadow-sm" : "text-slate-600"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {groups.length > 0 && (
          <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} className="input w-full sm:w-44">
            <option value="ALL">All groups</option>
            {groups.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        )}

        <div className="relative sm:ml-auto sm:w-64">
          <Search size={15} className="absolute left-3 top-3 text-slate-400" />
          <input
            className="input pl-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, SKU, shelf, supplier…"
          />
        </div>
      </div>

      {/* Items List */}
      {filtered.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-12 text-center text-slate-400">
          <Package size={40} className="text-slate-300" />
          <p>{items.length ? "No local items match your filter." : "No local stock items yet. Add your shop or warehouse stock!"}</p>
          {!items.length && (
            <button type="button" onClick={() => setItemModal({})} className="btn btn-primary">
              <Plus size={16} /> Add first local item
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((it) => {
            const out = it.stock <= 0;
            const low = !out && it.stock <= it.min_stock;
            return (
              <div key={it.id} className="card flex flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {it.sku && <span className="font-mono text-[11px] font-semibold text-slate-400">{it.sku}</span>}
                      <h3 className="truncate text-base font-bold text-slate-900">{it.name}</h3>
                    </div>
                    {it.group_name && (
                      <span className="badge shrink-0 bg-slate-100 text-slate-700 ring-slate-200">{it.group_name}</span>
                    )}
                  </div>

                  <div className="mt-3 flex items-baseline justify-between">
                    <div>
                      <p className="text-xs text-slate-400">In Stock</p>
                      <p className={`text-2xl font-extrabold ${out ? "text-rose-600" : low ? "text-amber-600" : "text-slate-900"}`}>
                        {it.stock} <span className="text-sm font-medium text-slate-500">{it.unit}</span>
                      </p>
                    </div>
                    <div className="text-right text-xs">
                      <p className="text-slate-500">Sell: <b className="text-slate-900">{formatMoney(it.selling_price)}</b></p>
                      <p className="text-slate-400">Cost: {formatMoney(it.cost_price)}</p>
                    </div>
                  </div>

                  {(low || out) && (
                    <p className={`mt-2 flex items-center gap-1 text-xs font-semibold ${out ? "text-rose-600" : "text-amber-700"}`}>
                      <AlertTriangle size={13} /> {out ? "Out of stock" : `Low stock (min ${it.min_stock} ${it.unit})`}
                    </p>
                  )}

                  {(it.location || it.supplier) && (
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                      {it.location && <span className="flex items-center gap-1"><MapPin size={12} /> {it.location}</span>}
                      {it.supplier && <span>Supplier: {it.supplier}</span>}
                    </div>
                  )}
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMoveModal({ item: it, type: "IN" })}
                      className="btn btn-outline btn-sm text-emerald-700"
                    >
                      <Plus size={13} /> Stock In
                    </button>
                    <button
                      type="button"
                      onClick={() => setMoveModal({ item: it, type: "OUT" })}
                      disabled={out}
                      className="btn btn-outline btn-sm text-amber-700"
                    >
                      <Minus size={13} /> Out
                    </button>
                    <button
                      type="button"
                      onClick={() => setMoveModal({ item: it, type: "SALE" })}
                      disabled={out}
                      className="btn btn-primary btn-sm"
                    >
                      <ShoppingCart size={13} /> Sell
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setItemModal(it)}
                      className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900"
                    >
                      <Pencil size={12} /> Edit details
                    </button>
                    <form action={deleteLocalItemAction}>
                      <input type="hidden" name="id" value={it.id} />
                      <ConfirmButton
                        message={`Delete "${it.name}" and its local stock history?`}
                        className="inline-flex items-center gap-1 font-medium text-rose-600 hover:underline"
                      >
                        <Trash2 size={12} /> Delete
                      </ConfirmButton>
                    </form>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Item Modal */}
      {itemModal !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs" onClick={() => setItemModal(null)}>
          <div className="card max-h-[90vh] w-full max-w-lg overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">{itemModal.id ? "Edit Local Item" : "Add Local Stock Item"}</h2>
              <button type="button" onClick={() => setItemModal(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>

            <form action={itemFormAction} className="space-y-4">
              {itemModal.id && <input type="hidden" name="id" value={itemModal.id} />}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="label">Item Name</label>
                  <input className="input" name="name" defaultValue={itemModal.name} placeholder="e.g. Blank Black Tee (L) / Packaging Box" required />
                </div>
                <div>
                  <label className="label">SKU / Code</label>
                  <input className="input font-mono" name="sku" defaultValue={itemModal.sku} placeholder="LOC-001" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Group / Category</label>
                  <input className="input" name="group_name" defaultValue={itemModal.group_name} placeholder="e.g. Raw Material, Shop Stock" />
                </div>
                <div>
                  <label className="label">Unit</label>
                  <select className="input" name="unit" defaultValue={itemModal.unit || "pcs"}>
                    {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Current Stock Qty</label>
                  <input className="input" name="stock" type="number" step="any" min={0} defaultValue={itemModal.stock ?? 0} required />
                </div>
                <div>
                  <label className="label">Low Stock Alert Below</label>
                  <input className="input" name="min_stock" type="number" step="any" min={0} defaultValue={itemModal.min_stock ?? 5} required />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Cost Price (Rs.)</label>
                  <input className="input" name="cost_price" type="number" step="0.01" min={0} defaultValue={itemModal.cost_price ?? 0} />
                </div>
                <div>
                  <label className="label">Selling Price (Rs.)</label>
                  <input className="input" name="selling_price" type="number" step="0.01" min={0} defaultValue={itemModal.selling_price ?? 0} />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Supplier (optional)</label>
                  <input className="input" name="supplier" defaultValue={itemModal.supplier} placeholder="Supplier name / phone" />
                </div>
                <div>
                  <label className="label">Shelf / Location (optional)</label>
                  <input className="input" name="location" defaultValue={itemModal.location} placeholder="Rack A-2 / Store Room" />
                </div>
              </div>

              <div>
                <label className="label">Note (optional)</label>
                <input className="input" name="note" defaultValue={itemModal.note} placeholder="Extra notes…" />
              </div>

              {itemState?.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{itemState.error}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setItemModal(null)} className="btn btn-outline">Cancel</button>
                <SubmitButton className="btn btn-primary" pendingText="Saving…">
                  {itemModal.id ? "Save changes" : "Add item"}
                </SubmitButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock In / Stock Out / Walk-in Sale Modal */}
      {moveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs" onClick={() => setMoveModal(null)}>
          <div className="card w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">
                  {moveModal.type === "IN" ? "Stock In (Restock)" : moveModal.type === "SALE" ? "Record Walk-In Sale" : "Stock Out / Usage"}
                </h2>
                <p className="text-xs text-slate-500">
                  {moveModal.item.name} · Available: <b>{moveModal.item.stock} {moveModal.item.unit}</b>
                </p>
              </div>
              <button type="button" onClick={() => setMoveModal(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>

            <form action={moveFormAction} className="space-y-4">
              <input type="hidden" name="itemId" value={moveModal.item.id} />
              <input type="hidden" name="type" value={moveModal.type} />

              <div>
                <label className="label">Quantity ({moveModal.item.unit})</label>
                <input
                  className="input"
                  name="qty"
                  type="number"
                  step="any"
                  min="0.01"
                  max={moveModal.type === "IN" ? undefined : moveModal.item.stock}
                  defaultValue={1}
                  required
                />
              </div>

              {moveModal.type === "SALE" && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label">Selling Price / Unit (Rs.)</label>
                      <input
                        className="input"
                        name="unit_price"
                        type="number"
                        step="0.01"
                        min={0}
                        defaultValue={moveModal.item.selling_price}
                        required
                      />
                    </div>
                    <div>
                      <label className="label">Payment Method</label>
                      <select className="input" name="payment_method" defaultValue="CASH">
                        <option value="CASH">Cash</option>
                        <option value="CARD">Card</option>
                        <option value="BANK">Bank Transfer</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="label">Customer Name (optional)</label>
                    <input className="input" name="customer_name" placeholder="Walk-in customer" />
                  </div>
                </>
              )}

              <div>
                <label className="label">Note (optional)</label>
                <input
                  className="input"
                  name="note"
                  placeholder={
                    moveModal.type === "IN"
                      ? "e.g. Bought from supplier"
                      : moveModal.type === "SALE"
                      ? "e.g. Shop counter sale"
                      : "e.g. Used for custom order / damaged"
                  }
                />
              </div>

              {moveState?.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{moveState.error}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setMoveModal(null)} className="btn btn-outline">Cancel</button>
                <SubmitButton className="btn btn-primary" pendingText="Saving…">
                  {moveModal.type === "IN" ? "Add Stock" : moveModal.type === "SALE" ? "Confirm Sale" : "Deduct Stock"}
                </SubmitButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
