import "server-only";
import crypto from "node:crypto";
import { queryOne, queryAll, execute, tx } from "./db";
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

async function newOrderCode() {
  for (let i = 0; i < 10; i++) {
    const code = "TS-" + randomCode(8);
    if (!(await queryOne("SELECT 1 FROM orders WHERE code = ?", [code]))) return code;
  }
  throw new Error("Could not generate order code");
}

export class OrderError extends Error {}

/**
 * Create a new PENDING order from the public storefront.
 * Stock is validated but NOT deducted until the owner confirms the order.
 */
export async function createOrder({ businessId, items, customer, paymentMethod, paymentSlip }) {
  const business = await queryOne("SELECT id, delivery_fee FROM businesses WHERE id = ?", [businessId]);
  if (!business) throw new OrderError("Store not found.");

  const merged = new Map();
  for (const it of items || []) {
    const vid = Number(it.variantId);
    const qty = Math.floor(Number(it.qty));
    if (!vid || !qty || qty < 1) continue;
    merged.set(vid, (merged.get(vid) || 0) + qty);
  }
  if (merged.size === 0) throw new OrderError("Your cart is empty.");

  const lines = [];
  for (const [vid, qty] of merged) {
    const v = await queryOne(
      `SELECT v.id, v.size, v.color, v.stock, p.id AS product_id, p.name, p.images, p.selling_price, p.cost_price, p.made_to_order
       FROM variants v JOIN products p ON p.id = v.product_id
       WHERE v.id = ? AND p.business_id = ? AND p.active = 1 AND p.deleted = 0`,
      [vid, businessId]
    );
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
  const code = await newOrderCode();

  return tx(async (t) => {
    const res = await t.execute(
      `INSERT INTO orders (business_id, code, customer_name, phone, address, city, note, payment_method, payment_slip,
        status, subtotal, delivery_fee, total, cost_total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?)`,
      [
        businessId, code, customer.name, customer.phone, customer.address, customer.city || "", customer.note || "",
        paymentMethod, paymentSlip || null, subtotal, deliveryFee, total, costTotal,
      ]
    );
    const orderId = res.lastInsertRowid;
    for (const l of lines) {
      await t.execute(
        `INSERT INTO order_items (order_id, product_id, variant_id, product_name, image, size, color, qty, unit_price, unit_cost)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderId, l.product_id, l.id, l.name, parseImages(l.images)[0] || null, l.size, l.color, l.qty, l.selling_price, l.cost_price]
      );
    }
    await t.execute("INSERT INTO order_history (order_id, status, note) VALUES (?, 'PENDING', 'Order placed')", [orderId]);
    return code;
  });
}

/**
 * Move an order to a new status, handling stock deduction (on confirm),
 * restocking (on cancel / return), invoice numbering and COD payment.
 */
export async function changeOrderStatus(businessId, orderId, newStatus, note = "") {
  return tx(async (t) => {
    const order = await t.queryOne("SELECT * FROM orders WHERE id = ? AND business_id = ?", [orderId, businessId]);
    if (!order) throw new OrderError("Order not found.");
    const allowed = TRANSITIONS[order.status] || [];
    if (!allowed.includes(newStatus)) {
      throw new OrderError(`Cannot change status from ${order.status} to ${newStatus}.`);
    }
    const items = await t.queryAll("SELECT * FROM order_items WHERE order_id = ?", [orderId]);
    let stockDeducted = order.stock_deducted;

    // 1) Deduct stock when the order becomes confirmed (skip made_to_order products)
    if (REVENUE_STATUSES.includes(newStatus) && !stockDeducted) {
      const problems = [];
      const toDeduct = [];
      for (const it of items) {
        const v = await t.queryOne(
          "SELECT v.stock, p.made_to_order FROM variants v JOIN products p ON p.id = v.product_id WHERE v.id = ?",
          [it.variant_id]
        );
        if (!v) problems.push(`${it.product_name} (${it.size}/${it.color}) no longer exists`);
        else if (!v.made_to_order && v.stock < it.qty) {
          problems.push(`${it.product_name} (${it.size}/${it.color}): only ${v.stock} in stock, needs ${it.qty}`);
        } else if (!v.made_to_order) {
          toDeduct.push(it);
        }
      }
      if (problems.length) throw new OrderError("Not enough stock – " + problems.join("; "));
      for (const it of toDeduct) {
        await t.execute("UPDATE variants SET stock = stock - ? WHERE id = ?", [it.qty, it.variant_id]);
      }
      stockDeducted = 1;
    }

    // 2) Restock when cancelled or returned (skip made_to_order products)
    if ((newStatus === "CANCELLED" || newStatus === "RETURNED") && stockDeducted) {
      for (const it of items) {
        if (it.variant_id) {
          const v = await t.queryOne(
            "SELECT p.made_to_order FROM variants v JOIN products p ON p.id = v.product_id WHERE v.id = ?",
            [it.variant_id]
          );
          if (v && !v.made_to_order) {
            await t.execute("UPDATE variants SET stock = stock + ? WHERE id = ?", [it.qty, it.variant_id]);
          }
        }
      }
      stockDeducted = 0;
    }

    // 3) Auto-generate invoice number on confirmation
    let invoiceNo = order.invoice_no;
    let invoiceDate = order.invoice_date;
    if (newStatus === "CONFIRMED" && !invoiceNo) {
      await t.execute("UPDATE businesses SET invoice_seq = invoice_seq + 1 WHERE id = ?", [businessId]);
      const { invoice_seq } = await t.queryOne("SELECT invoice_seq FROM businesses WHERE id = ?", [businessId]);
      const year = new Date().getFullYear();
      invoiceNo = `INV-${year}-${String(invoice_seq).padStart(5, "0")}`;
      invoiceDate = new Date().toISOString();
    }

    // 4) COD is collected on delivery
    let paymentStatus = order.payment_status;
    if (newStatus === "DELIVERED" && order.payment_method === "COD") paymentStatus = "PAID";

    await t.execute(
      `UPDATE orders SET status = ?, stock_deducted = ?, invoice_no = ?, invoice_date = ?, payment_status = ?,
        updated_at = datetime('now') WHERE id = ?`,
      [newStatus, stockDeducted, invoiceNo, invoiceDate, paymentStatus, orderId]
    );
    await t.execute("INSERT INTO order_history (order_id, status, note) VALUES (?, ?, ?)", [orderId, newStatus, note || ""]);
    return newStatus;
  });
}

export async function setPaymentStatus(businessId, orderId, status) {
  const r = await execute(
    "UPDATE orders SET payment_status = ?, updated_at = datetime('now') WHERE id = ? AND business_id = ?",
    [status === "PAID" ? "PAID" : "UNPAID", orderId, businessId]
  );
  if (!r.changes) throw new OrderError("Order not found.");
}

export async function getOrderItems(orderId) {
  return queryAll("SELECT * FROM order_items WHERE order_id = ? ORDER BY id", [orderId]);
}

export async function getOrderHistory(orderId) {
  return queryAll("SELECT * FROM order_history WHERE order_id = ? ORDER BY id", [orderId]);
}

export async function getOwnerOrder(businessId, orderId) {
  return queryOne("SELECT * FROM orders WHERE id = ? AND business_id = ?", [orderId, businessId]);
}

export async function getOrderByCode(code) {
  return queryOne("SELECT * FROM orders WHERE code = ?", [String(code || "").trim().toUpperCase()]);
}
