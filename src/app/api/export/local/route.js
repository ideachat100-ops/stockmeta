import { getBusiness } from "@/lib/auth";
import { queryAll } from "@/lib/db";
import { formatDate } from "@/lib/utils";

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

function respond(header, rows, filenameBase, format) {
  if (format === "csv") {
    const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filenameBase}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8" />
<style>
  table { border-collapse: collapse; font-family: Arial, sans-serif; font-size: 12px; }
  th { background-color: #0f172a; color: #ffffff; font-weight: bold; border: 1px solid #cbd5e1; padding: 6px 10px; text-align: left; }
  td { border: 1px solid #cbd5e1; padding: 5px 10px; vertical-align: top; }
</style></head>
<body><table>
  <thead><tr>${header.map((h) => `<th>${escHtml(h)}</th>`).join("")}</tr></thead>
  <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${escHtml(c)}</td>`).join("")}</tr>`).join("\n")}</tbody>
</table></body></html>`;

  return new Response("\uFEFF" + html, {
    headers: {
      "Content-Type": "application/vnd.ms-excel; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filenameBase}.xls"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(req) {
  const business = await getBusiness();
  if (!business) return new Response("Unauthorized", { status: 401 });

  const url = new URL(req.url);
  const kind = url.searchParams.get("type") === "movements" ? "movements" : "items";
  const format = url.searchParams.get("format") === "csv" ? "csv" : "xls";
  const date = new Date().toISOString().slice(0, 10);

  if (kind === "items") {
    const items = await queryAll("SELECT * FROM local_items WHERE business_id = ? ORDER BY id DESC", [business.id]);
    const header = ["SKU", "Item Name", "Group", "Stock", "Unit", "Min Alert", "Cost Price (Rs)", "Selling Price (Rs)", "Stock Value (Rs)", "Supplier", "Location", "Note"];
    const rows = items.map((i) => [
      i.sku || "",
      i.name,
      i.group_name || "",
      i.stock,
      i.unit,
      i.min_stock,
      Number(i.cost_price || 0).toFixed(2),
      Number(i.selling_price || 0).toFixed(2),
      (Number(i.stock || 0) * Number(i.cost_price || 0)).toFixed(2),
      i.supplier || "",
      i.location || "",
      i.note || "",
    ]);
    return respond(header, rows, `${business.slug}-local-stock-${date}`, format);
  }

  const moveType = url.searchParams.get("moveType") || "ALL";
  const from = url.searchParams.get("from") || "";
  const to = url.searchParams.get("to") || "";
  const q = String(url.searchParams.get("q") || "").trim();

  const where = ["business_id = ?"];
  const args = [business.id];
  if (moveType && moveType !== "ALL") { where.push("type = ?"); args.push(moveType); }
  if (from) { where.push("date(created_at, '+330 minutes') >= ?"); args.push(from); }
  if (to) { where.push("date(created_at, '+330 minutes') <= ?"); args.push(to); }
  if (q) { where.push("(item_name LIKE ? OR customer_name LIKE ? OR note LIKE ?)"); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }

  const movs = await queryAll(`SELECT * FROM local_movements WHERE ${where.join(" AND ")} ORDER BY id DESC`, args);
  let projectSales = [];
  if (moveType === "ALL" || moveType === "SALE") {
    const pWhere = ["e.business_id = ?", "e.kind = 'SALE'", "p.connect_local = 1"];
    const pArgs = [business.id];
    if (from) { pWhere.push("date(e.created_at, '+330 minutes') >= ?"); pArgs.push(from); }
    if (to) { pWhere.push("date(e.created_at, '+330 minutes') <= ?"); pArgs.push(to); }
    if (q) { pWhere.push("(e.title LIKE ? OR e.customer_name LIKE ? OR e.note LIKE ? OR p.name LIKE ?)"); pArgs.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`); }
    const pRows = await queryAll(
      `SELECT e.*, p.name AS project_name FROM project_entries e JOIN projects p ON p.id = e.project_id WHERE ${pWhere.join(" AND ")} ORDER BY e.id DESC`,
      pArgs
    );
    projectSales = pRows.map((p) => ({
      created_at: p.created_at,
      item_name: `${p.title} [Project: ${p.project_name}]`,
      type: "SALE",
      qty: p.qty || 1,
      unit_price: Number(p.qty || 1) > 0 ? Number(p.amount) / Number(p.qty || 1) : Number(p.amount),
      unit_cost: 0,
      customer_name: p.customer_name || "",
      payment_method: "PROJECT",
      note: p.note || "",
    }));
  }

  const allRows = [...movs, ...projectSales].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const header = ["Date", "Item Name", "Type", "Quantity", "Unit Price (Rs)", "Amount (Rs)", "Profit (Rs)", "Customer", "Payment", "Note"];
  const rows = allRows.map((m) => {
    const amt = m.type === "SALE" ? Number(m.qty) * Number(m.unit_price) : 0;
    const profit = m.type === "SALE" ? Number(m.qty) * (Number(m.unit_price) - Number(m.unit_cost)) : 0;
    return [
      formatDate(m.created_at),
      m.item_name,
      m.type,
      m.qty,
      Number(m.unit_price || 0).toFixed(2),
      amt.toFixed(2),
      profit.toFixed(2),
      m.customer_name || "",
      m.type === "SALE" ? m.payment_method : "",
      m.note || "",
    ];
  });
  return respond(header, rows, `${business.slug}-local-log-${date}`, format);
}
