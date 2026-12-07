import "server-only";
import crypto from "node:crypto";
import { db, tx, plain, plainAll } from "./db";
import { REVENUE_STATUSES, parseImages } from "./utils";

export const TRANSITIONS = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PACKING", "CANCELLED"],
  PACKING: ["DISPATCHED", "CANCELLED"],
  DISPATCHED: ["DELIVERED", "RETURNED", "CANCELLED"],
  DELIVERED: ["RETURNED"],
  CANCELLED: [],
  RETURNED: [],
};

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function randomCode(len = 8) {
  const bytes = crypto.randomBytes(len);
  let s = "";
  for (let i = 0; i < len; i++) s += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return s;
}

function newOrderCode() {
  for (let i = 0; i < 10; i++) {
    const code = "TS-" + randomCode(8);
    if (!db.prepare("SELECT 1 FROM orders WHERE code = ?").get(code)) return code;
  }
  throw new Error("Could not generate order code");
}

export class OrderError extends Error {}

/**
 * Create a new PENDING order from the public storefront.
 * Stock is validated but NOT deducted until the owner confirms the order.
 */
export function createOrder({ businessId, items, customer, paymentMethod, paymentSlip }) {
  const business = db.prepare("SELECT id, delivery_fee FROM businesses WHERE id = ?").get(businessId);
  if (!business) throw new OrderError("Store not found.");

  // merge duplicates
  const merged = new Map();
  for (const it of items || []) {
    const vid = Number(it.variantId);
    const qty = Math.floor(Number(it.qty));
    if (!vid || !qty || qty < 1) continue;
    merged.set(vid, (merged.get(vid) || 0) + qty);
  }
  if (merged.size === 0) throw new OrderError("Your cart is empty.");

  const getVariant = db.prepare(`
    SELECT v.id, v.size, v.color, v.stock, p.id AS product_id, p.name, p.images, p.selling_price, p.cost_price, p.made_to_order
    FROM variants v JOIN products p ON p.id = v.product_id
    WHERE v.id = ? AND p.business_id = ? AND p.active = 1 AND p.deleted = 0`);

  const lines = [];
  for (const [vid, qty] of merged) {
    const v = getVariant.get(vid, businessId);
    if (!v) throw new OrderError("One of the items is no longer available.");
    if (qty > 50) throw new OrderError("Maximum 50 pieces per item.");
    if (!v.made_to_order && v.stock < qty) {
      throw new OrderError(
        v.stock <= 0
          ? `${v.name} (${v.size} / ${v.color}) is out of stock.`
          : `Only ${v.stock} left for ${v.name} (${v.size} / ${v.color}).`
      );
    }
    lines.push({ ...v, qty });
  }

  const subtotal = lines.reduce((s, l) => s + l.selling_price * l.qty, 0);
  const costTotal = lines.reduce((s, l) => s + l.cost_price * l.qty, 0);
  const deliveryFee = Number(business.delivery_fee || 0);
  const total = subtotal + deliveryFee;
  const code = newOrderCode();

  return tx(() => {
    const res = db
      .prepare(
        `INSERT INTO orders (business_id, code, customer_name, phone, address, city, note, payment_method, payment_slip,
          status, subtotal, delivery_fee, total, cost_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?)`
      )
      .run(
        businessId, code, customer.name, customer.phone, customer.address, customer.city || "", customer.note || "",
        paymentMethod, paymentSlip || null, subtotal, deliveryFee, total, costTotal
      );
    const orderId = Number(res.lastInsertRowid);
    const ins = db.prepare(
      `INSERT INTO order_items (order_id, product_id, variant_id, product_name, image, size, color, qty, unit_price, unit_cost)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const l of lines) {
      ins.run(orderId, l.product_id, l.id, l.name, parseImages(l.images)[0] || null, l.size, l.color, l.qty, l.selling_price, l.cost_price);
    }
    db.prepare("INSERT INTO order_history (order_id, status, note) VALUES (?, 'PENDING', 'Order placed')").run(orderId);
    return code;
  });
}

/**
 * Move an order to a new status, handling stock deduction (on confirm),
 * restocking (on cancel / return), invoice numbering and COD payment.
 */
export function changeOrderStatus(businessId, orderId, newStatus, note = "") {
  return tx(() => {
    const order = db.prepare("SELECT * FROM orders WHERE id = ? AND business_id = ?").get(orderId, businessId);
    if (!order) throw new OrderError("Order not found.");
    const allowed = TRANSITIONS[order.status] || [];
    if (!allowed.includes(newStatus)) {
      throw new OrderError(`Cannot change status from ${order.status} to ${newStatus}.`);
    }
    const items = db.prepare("SELECT * FROM order_items WHERE order_id = ?").all(orderId);
    let stockDeducted = order.stock_deducted;

    // 1) Deduct stock when the order becomes confirmed (skip made_to_order products)
    if (REVENUE_STATUSES.includes(newStatus) && !stockDeducted) {
      const getStock = db.prepare(
        "SELECT v.stock, p.made_to_order FROM variants v JOIN products p ON p.id = v.product_id WHERE v.id = ?"
      );
      const problems = [];
      for (const it of items) {
        const v = getStock.get(it.variant_id);
        if (!v) problems.push(`${it.product_name} (${it.size}/${it.color}) no longer exists`);
        else if (!v.made_to_order && v.stock < it.qty) {
          problems.push(`${it.product_name} (${it.size}/${it.color}): only ${v.stock} in stock, needs ${it.qty}`);
        }
      }
      if (problems.length) throw new OrderError("Not enough stock – " + problems.join("; "));
      const dec = db.prepare("UPDATE variants SET stock = stock - ? WHERE id = ?");
      for (const it of items) {
        const v = getStock.get(it.variant_id);
        if (v && !v.made_to_order) dec.run(it.qty, it.variant_id);
      }
      stockDeducted = 1;
    }

    // 2) Restock when cancelled or returned (skip made_to_order products)
    if ((newStatus === "CANCELLED" || newStatus === "RETURNED") && stockDeducted) {
      const getMto = db.prepare(
        "SELECT p.made_to_order FROM variants v JOIN products p ON p.id = v.product_id WHERE v.id = ?"
      );
      const inc = db.prepare("UPDATE variants SET stock = stock + ? WHERE id = ?");
      for (const it of items) {
        if (it.variant_id) {
          const v = getMto.get(it.variant_id);
          if (v && !v.made_to_order) inc.run(it.qty, it.variant_id);
        }
      }
      stockDeducted = 0;
    }

    // 3) Auto-generate invoice number on confirmation
    let invoiceNo = order.invoice_no;
    let invoiceDate = order.invoice_date;
    if (newStatus === "CONFIRMED" && !invoiceNo) {
      db.prepare("UPDATE businesses SET invoice_seq = invoice_seq + 1 WHERE id = ?").run(businessId);
      const { invoice_seq } = db.prepare("SELECT invoice_seq FROM businesses WHERE id = ?").get(businessId);
      const year = new Date().getFullYear();
      invoiceNo = `INV-${year}-${String(invoice_seq).padStart(5, "0")}`;
      invoiceDate = new Date().toISOString();
    }

    // 4) COD is collected on delivery
    let paymentStatus = order.payment_status;
    if (newStatus === "DELIVERED" && order.payment_method === "COD") paymentStatus = "PAID";

    db.prepare(
      `UPDATE orders SET status = ?, stock_deducted = ?, invoice_no = ?, invoice_date = ?, payment_status = ?,
        updated_at = datetime('now') WHERE id = ?`
    ).run(newStatus, stockDeducted, invoiceNo, invoiceDate, paymentStatus, orderId);
    db.prepare("INSERT INTO order_history (order_id, status, note) VALUES (?, ?, ?)").run(orderId, newStatus, note || "");
    return newStatus;
  });
}

export function setPaymentStatus(businessId, orderId, status) {
  const r = db
    .prepare("UPDATE orders SET payment_status = ?, updated_at = datetime('now') WHERE id = ? AND business_id = ?")
    .run(status === "PAID" ? "PAID" : "UNPAID", orderId, businessId);
  if (!r.changes) throw new OrderError("Order not found.");
}

export function getOrderItems(orderId) {
  return plainAll(db.prepare("SELECT * FROM order_items WHERE order_id = ? ORDER BY id").all(orderId));
}

export function getOrderHistory(orderId) {
  return plainAll(db.prepare("SELECT * FROM order_history WHERE order_id = ? ORDER BY id").all(orderId));
}

export function getOwnerOrder(businessId, orderId) {
  const o = db.prepare("SELECT * FROM orders WHERE id = ? AND business_id = ?").get(orderId, businessId);
  return plain(o);
}

export function getOrderByCode(code) {
  const o = db.prepare("SELECT * FROM orders WHERE code = ?").get(String(code || "").trim().toUpperCase());
  return plain(o);
}
