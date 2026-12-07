"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, tx } from "@/lib/db";
import { requireBusiness } from "@/lib/auth";
import { getSubscriptionInfo } from "@/lib/subscription";
import { saveUpload, removeUpload } from "@/lib/uploads";
import { parseImages } from "@/lib/utils";

function parseVariants(raw) {
  let list;
  try {
    list = JSON.parse(String(raw || "[]"));
  } catch {
    return null;
  }
  const seen = new Set();
  const out = [];
  for (const v of list) {
    const size = String(v.size || "").trim().toUpperCase().slice(0, 10);
    const color = String(v.color || "").trim().slice(0, 30);
    if (!size || !color) continue;
    const key = `${size}|${color.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const hex = /^#[0-9a-f]{6}$/i.test(v.color_hex) ? v.color_hex : "#111827";
    out.push({ size, color, color_hex: hex, stock: Math.max(0, Math.floor(Number(v.stock) || 0)) });
  }
  return out;
}

async function readProductForm(formData) {
  const name = String(formData.get("name") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const selling = Number(formData.get("selling_price"));
  const cost = Number(formData.get("cost_price"));
  const active = formData.get("active") ? 1 : 0;
  const madeToOrder = formData.get("made_to_order") ? 1 : 0;
  const variants = parseVariants(formData.get("variants"));

  if (name.length < 2) return { error: "Please enter a design name." };
  if (!Number.isFinite(selling) || selling <= 0) return { error: "Please enter a valid selling price." };
  if (!Number.isFinite(cost) || cost < 0) return { error: "Please enter a valid cost price." };
  if (!variants || variants.length === 0) return { error: "Add at least one size and one colour." };

  const newImages = [];
  try {
    for (const f of formData.getAll("images")) {
      const saved = await saveUpload(f, "public", 5);
      if (saved) newImages.push(saved);
    }
  } catch (e) {
    newImages.forEach(removeUpload);
    return { error: e.message };
  }
  const keep = formData.getAll("keepImages").map(String);
  return { data: { name, description, selling, cost, active, madeToOrder, variants, newImages, keep } };
}

export async function createProduct(_prev, formData) {
  const business = await requireBusiness();
  if (!getSubscriptionInfo(business).active) {
    return { error: "Active subscription required to add products. Please subscribe first." };
  }
  const { error, data } = await readProductForm(formData);
  if (error) return { error };

  const id = tx(() => {
    const res = db
      .prepare(
        "INSERT INTO products (business_id, name, description, images, selling_price, cost_price, made_to_order, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      )
      .run(business.id, data.name, data.description, JSON.stringify(data.newImages), data.selling, data.cost, data.madeToOrder, data.active);
    const pid = Number(res.lastInsertRowid);
    const ins = db.prepare("INSERT INTO variants (product_id, size, color, color_hex, stock) VALUES (?, ?, ?, ?, ?)");
    for (const v of data.variants) ins.run(pid, v.size, v.color, v.color_hex, v.stock);
    return pid;
  });
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/products?saved=${id}`);
}

export async function updateProduct(productId, _prev, formData) {
  const business = await requireBusiness();
  const product = db.prepare("SELECT * FROM products WHERE id = ? AND business_id = ? AND deleted = 0").get(productId, business.id);
  if (!product) return { error: "Product not found." };
  const { error, data } = await readProductForm(formData);
  if (error) return { error };

  const oldImages = parseImages(product.images);
  const kept = oldImages.filter((img) => data.keep.includes(img));
  const removed = oldImages.filter((img) => !kept.includes(img));
  const images = [...kept, ...data.newImages];

  tx(() => {
    db.prepare(
      "UPDATE products SET name = ?, description = ?, images = ?, selling_price = ?, cost_price = ?, made_to_order = ?, active = ? WHERE id = ?"
    ).run(data.name, data.description, JSON.stringify(images), data.selling, data.cost, data.madeToOrder, data.active, productId);

    const existing = db.prepare("SELECT id, size, color FROM variants WHERE product_id = ?").all(productId);
    const byKey = new Map(existing.map((v) => [`${v.size}|${v.color.toLowerCase()}`, v]));
    const keepIds = new Set();
    const upd = db.prepare("UPDATE variants SET size = ?, color = ?, color_hex = ?, stock = ? WHERE id = ?");
    const ins = db.prepare("INSERT INTO variants (product_id, size, color, color_hex, stock) VALUES (?, ?, ?, ?, ?)");
    for (const v of data.variants) {
      const ex = byKey.get(`${v.size}|${v.color.toLowerCase()}`);
      if (ex) {
        upd.run(v.size, v.color, v.color_hex, v.stock, ex.id);
        keepIds.add(ex.id);
      } else {
        ins.run(productId, v.size, v.color, v.color_hex, v.stock);
      }
    }
    const del = db.prepare("DELETE FROM variants WHERE id = ?");
    for (const v of existing) if (!keepIds.has(v.id)) del.run(v.id);
  });
  removed.forEach(removeUpload);
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/products?saved=${productId}`);
}

export async function toggleProduct(formData) {
  const business = await requireBusiness();
  const id = Number(formData.get("id"));
  db.prepare("UPDATE products SET active = 1 - active WHERE id = ? AND business_id = ?").run(id, business.id);
  revalidatePath("/dashboard/products");
}

export async function deleteProduct(formData) {
  const business = await requireBusiness();
  const id = Number(formData.get("id"));
  // Soft delete – keeps order history intact
  db.prepare("UPDATE products SET deleted = 1, active = 0 WHERE id = ? AND business_id = ?").run(id, business.id);
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/products");
}

/** Quick +/- stock adjustment from the products list */
export async function adjustStock(formData) {
  const business = await requireBusiness();
  const variantId = Number(formData.get("variantId"));
  const delta = Math.trunc(Number(formData.get("delta")) || 0);
  db.prepare(
    `UPDATE variants SET stock = MAX(0, stock + ?)
     WHERE id = ? AND product_id IN (SELECT id FROM products WHERE business_id = ?)`
  ).run(delta, variantId, business.id);
  revalidatePath("/dashboard", "layout");
}
