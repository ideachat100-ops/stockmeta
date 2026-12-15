import { getBusiness } from "@/lib/auth";
import { queryAll } from "@/lib/db";
import { formatDate, REVENUE_STATUSES } from "@/lib/utils";

export const dynamic = "force-dynamic";

function escHtml(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * Full Order History Export: /api/export/history?status=ALL&from=...&to=...&q=...&format=xls|csv
 */
export async function GET(req) {
  const business = await getBusiness();
  if (!business) return new Response("Unauthorized", { status: 401 });

  const url = new URL(req.url);
  const status = url.searchParams.get("status") || "ALL";
  const from = url.searchParams.get("from") || "";
  const to = url.searchParams.get("to") || "";
  const q = String(url.searchParams.get("q") || "").trim();
  const format = url.searchParams.get("format") === "csv" ? "csv" : "xls";

  const where = ["business_id = ?"];
  const args = [business.id];
  if (status && status !== "ALL") {
    where.push("status = ?");
    args.push(status);
  }
  if (from) {
    where.push("date(created_at, '+330 minutes') >= ?");
    args.push(from);
  }
  if (to) {
    where.push("date(created_at, '+330 minutes') <= ?");
    args.push(to);
  }
  if (q) {
    where.push("(code LIKE ? OR customer_name LIKE ? OR phone LIKE ? OR invoice_no LIKE ?)");
    args.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  }

  const orders = await queryAll(
    `SELECT * FROM orders WHERE ${where.join(" AND ")} ORDER BY id DESC`,
    args
  );

  const header = [
    "Order ID",
    "Date",
    "Invoice No",
    "Customer Name",
    "Phone",
    "Address",
    "City",
    "Items",
    "Pieces",
    "Status",
    "Payment Method",
    "Payment Status",
    "Subtotal (Rs)",
    "Delivery Fee (Rs)",
    "Total (Rs)",
    "Cost (Rs)",
    "Profit (Rs)",
    "Note",
  ];

  const rows = [];
  for (const o of orders) {
    const items = await queryAll("SELECT product_name, size, color, qty FROM order_items WHERE order_id = ?", [o.id]);
    const pieces = items.reduce((s, i) => s + Number(i.qty || 0), 0);
    const isRev = REVENUE_STATUSES.includes(o.status);
    const profit = isRev ? Number(o.subtotal || 0) - Number(o.cost_total || 0) : 0;

    rows.push([
      o.code,
      formatDate(o.created_at),
      o.invoice_no || "",
      o.customer_name,
      o.phone,
      o.address.replace(/\s*\n\s*/g, ", "),
      o.city || "",
      items.map((i) => `${i.qty}x ${i.product_name} (${i.size}/${i.color})`).join("; "),
      pieces,
      o.status,
      o.payment_method === "COD" ? "Cash on Delivery" : "Bank Transfer",
      o.payment_status === "PAID" ? "Paid" : "Unpaid",
      Number(o.subtotal || 0).toFixed(2),
      Number(o.delivery_fee || 0).toFixed(2),
      Number(o.total || 0).toFixed(2),
      Number(o.cost_total || 0).toFixed(2),
      profit.toFixed(2),
      o.note || "",
    ]);
  }

  const date = new Date().toISOString().slice(0, 10);

  if (format === "csv") {
    const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${business.slug}-order-history-${date}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  // Excel-compatible HTML workbook (.xls) with UTF-8 support
  const tableHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<style>
  table { border-collapse: collapse; font-family: Arial, sans-serif; font-size: 12px; }
  th { background-color: #0f172a; color: #ffffff; font-weight: bold; border: 1px solid #cbd5e1; padding: 6px 10px; text-align: left; }
  td { border: 1px solid #cbd5e1; padding: 5px 10px; vertical-align: top; }
</style>
</head>
<body>
<table>
  <thead>
    <tr>${header.map((h) => `<th>${escHtml(h)}</th>`).join("")}</tr>
  </thead>
  <tbody>
    ${rows.map((r) => `<tr>${r.map((c) => `<td>${escHtml(c)}</td>`).join("")}</tr>`).join("\n")}
  </tbody>
</table>
</body>
</html>`;

  return new Response("\uFEFF" + tableHtml, {
    headers: {
      "Content-Type": "application/vnd.ms-excel; charset=utf-8",
      "Content-Disposition": `attachment; filename="${business.slug}-order-history-${date}.xls"`,
      "Cache-Control": "no-store",
    },
  });
}
