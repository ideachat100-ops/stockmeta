"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { queryOne, execute, tx } from "@/lib/db";
import { requireBusiness } from "@/lib/auth";

const str = (fd, k, max = 200) => String(fd.get(k) || "").trim().slice(0, max);

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function randomShareCode() {
  const bytes = crypto.randomBytes(8);
  let s = "LS-";
  for (let i = 0; i < 8; i++) s += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return s;
}

export async function saveLocalItemAction(_prev, formData) {
  const business = await requireBusiness();
  const id = Number(formData.get("id") || 0);
  const name = str(formData, "name", 120);
  const sku = str(formData, "sku", 40);
  const groupName = str(formData, "group_name", 60);
  const unit = str(formData, "unit", 20) || "pcs";
  const supplier = str(formData, "supplier", 100);
  const location = str(formData, "location", 80);
  const cost = Math.max(0, Number(formData.get("cost_price")) || 0);
  const selling = Math.max(0, Number(formData.get("selling_price")) || 0);
  const stock = Math.max(0, Number(formData.get("stock")) || 0);
  const minStock = Math.max(0, Number(formData.get("min_stock")) || 0);
  const note = str(formData, "note", 300);

  if (name.length < 1) return { error: "Item name is required." };

  if (id > 0) {
    const existing = await queryOne("SELECT id FROM local_items WHERE id = ? AND business_id = ?", [id, business.id]);
    if (!existing) return { error: "Item not found." };
    await execute(
      `UPDATE local_items SET sku = ?, name = ?, group_name = ?, unit = ?, supplier = ?, location = ?,
        cost_price = ?, selling_price = ?, stock = ?, min_stock = ?, note = ?, updated_at = datetime('now')
       WHERE id = ? AND business_id = ?`,
      [sku, name, groupName, unit, supplier, location, cost, selling, stock, minStock, note, id, business.id]
    );
  } else {
    await tx(async (t) => {
      const res = await t.execute(
        `INSERT INTO local_items (business_id, sku, name, group_name, unit, supplier, location,
          cost_price, selling_price, stock, min_stock, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [business.id, sku, name, groupName, unit, supplier, location, cost, selling, stock, minStock, note]
      );
      if (stock > 0) {
        await t.execute(
          `INSERT INTO local_movements (business_id, item_id, item_name, type, qty, unit_price, unit_cost, note)
           VALUES (?, ?, ?, 'IN', ?, ?, ?, 'Opening stock')`,
          [business.id, res.lastInsertRowid, name, stock, selling, cost]
        );
      }
    });
  }

  revalidatePath("/dashboard/local");
  return { ok: id > 0 ? "Item updated." : "Item added to Local Stock.", ts: Date.now() };
}

export async function deleteLocalItemAction(formData) {
  const business = await requireBusiness();
  const id = Number(formData.get("id"));
  if (!id) return;
  await tx(async (t) => {
    await t.execute("DELETE FROM local_movements WHERE item_id = ? AND business_id = ?", [id, business.id]);
    await t.execute("DELETE FROM local_items WHERE id = ? AND business_id = ?", [id, business.id]);
  });
  revalidatePath("/dashboard/local");
}

/**
 * Record Stock In (purchase/restock), Stock Out (used/damaged), or Walk-In Sale (SALE).
 */
export async function recordLocalMovementAction(_prev, formData) {
  const business = await requireBusiness();
  const itemId = Number(formData.get("itemId"));
  const type = String(formData.get("type") || "IN").toUpperCase();
  const qty = Number(formData.get("qty"));
  const customerName = str(formData, "customer_name", 100);
  const paymentMethod = str(formData, "payment_method", 20) || "CASH";
  const note = str(formData, "note", 300);

  if (!["IN", "OUT", "SALE"].includes(type)) return { error: "Invalid movement type." };
  if (!Number.isFinite(qty) || qty <= 0) return { error: "Quantity must be greater than 0." };

  const customPriceRaw = formData.get("unit_price");

  let saleResult = null;
  try {
    await tx(async (t) => {
      const item = await t.queryOne("SELECT * FROM local_items WHERE id = ? AND business_id = ?", [itemId, business.id]);
      if (!item) throw new Error("Item not found.");

      const newStock = type === "IN" ? Number(item.stock) + qty : Number(item.stock) - qty;
      if (newStock < 0) {
        throw new Error(`Not enough stock for ${item.name} (Available: ${item.stock} ${item.unit}).`);
      }

      const unitPrice =
        customPriceRaw !== null && customPriceRaw !== "" && Number.isFinite(Number(customPriceRaw))
          ? Math.max(0, Number(customPriceRaw))
          : Number(item.selling_price || 0);

      let invoiceNo = null;
      let shareCode = null;
      if (type === "SALE") {
        await t.execute("UPDATE businesses SET invoice_seq = invoice_seq + 1 WHERE id = ?", [business.id]);
        const { invoice_seq } = await t.queryOne("SELECT invoice_seq FROM businesses WHERE id = ?", [business.id]);
        invoiceNo = `LOC-${new Date().getFullYear()}-${String(invoice_seq).padStart(5, "0")}`;
        shareCode = randomShareCode();
      }

      await t.execute("UPDATE local_items SET stock = ?, updated_at = datetime('now') WHERE id = ?", [newStock, item.id]);
      const ins = await t.execute(
        `INSERT INTO local_movements (business_id, item_id, item_name, type, qty, unit_price, unit_cost, customer_name, payment_method, invoice_no, share_code, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [business.id, item.id, item.name, type, qty, unitPrice, Number(item.cost_price || 0), customerName, paymentMethod, invoiceNo, shareCode, note]
      );
      if (type === "SALE") {
        saleResult = { saleId: ins.lastInsertRowid, invoiceNo, shareCode };
      }
    });
  } catch (e) {
    return { error: e.message || "Failed to update stock." };
  }

  revalidatePath("/dashboard/local");
  return {
    ok: type === "IN" ? "Stock added." : type === "SALE" ? "Offline sale recorded." : "Stock deducted.",
    ...saleResult,
    ts: Date.now(),
  };
}
