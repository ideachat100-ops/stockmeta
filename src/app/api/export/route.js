import { getBusiness } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * Courier export: /api/export?ids=1,2,3  (or ?status=READY for all ready-to-deliver orders)
 * Returns a UTF-8 CSV (with BOM so Excel shows Sinhala/Tamil text correctly).
 */
export async function GET(req) {
  const business = await getBusiness();
  if (!business) return new Response("Unauthorized", { status: 401 });
  const url = new URL(req.url);
  const ids = String(url.searchParams.get("ids") || "").split(",").map(Number).filter(Boolean).slice(0, 1000);

  let orders;
  if (ids.length) {
    orders = db
      .prepare(`SELECT * FROM orders WHERE business_id = ? AND id IN (${ids.map(() => "?").join(",")}) ORDER BY id`)
      .all(business.id, ...ids);
  } else {
    orders = db
      .prepare(`SELECT * FROM orders WHERE business_id = ? AND status IN ('CONFIRMED','PACKING') ORDER BY id`)
      .all(business.id);
  }

  const itemStmt = db.prepare("SELECT product_name, size, color, qty FROM order_items WHERE order_id = ?");
  const header = [
    "Order ID", "Invoice No", "Customer Name", "Phone", "Address", "City", "Items", "Pieces",
    "Payment Method", "Payment Status", "COD Amount (Rs)", "Order Total (Rs)", "Note",
  ];
  const rows = [header];
  for (const o of orders) {
    const items = itemStmt.all(o.id);
    const cod = o.payment_status === "PAID" ? 0 : o.total;
    rows.push([
      o.code, o.invoice_no || "", o.customer_name, o.phone, o.address.replace(/\s*\n\s*/g, ", "), o.city,
      items.map((i) => `${i.qty}x ${i.product_name} (${i.size}/${i.color})`).join("; "),
      items.reduce((s, i) => s + i.qty, 0),
      o.payment_method === "COD" ? "Cash on Delivery" : "Bank Transfer",
      o.payment_status === "PAID" ? "Paid" : "Unpaid",
      cod.toFixed(2), Number(o.total).toFixed(2), o.note,
    ]);
  }
  const csv = "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${business.slug}-deliveries-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
