import { requireBusiness } from "@/lib/auth";
import { queryAll, queryOne } from "@/lib/db";
import LocalBoard from "./LocalBoard";

export const metadata = { title: "Local Stock" };

export default async function LocalStockPage() {
  const business = await requireBusiness();

  const items = await queryAll(
    "SELECT * FROM local_items WHERE business_id = ? ORDER BY id DESC",
    [business.id]
  );

  const sales = await queryOne(
    `SELECT
      COALESCE(SUM(qty * unit_price), 0) AS revenue,
      COALESCE(SUM(qty * (unit_price - unit_cost)), 0) AS profit
     FROM local_movements WHERE business_id = ? AND type = 'SALE'`,
    [business.id]
  );

  const projectSales = await queryOne(
    `SELECT COALESCE(SUM(e.amount), 0) AS revenue
     FROM project_entries e JOIN projects p ON p.id = e.project_id
     WHERE e.business_id = ? AND e.kind = 'SALE' AND p.connect_local = 1`,
    [business.id]
  );

  const stats = {
    totalUnits: items.reduce((s, i) => s + Number(i.stock || 0), 0),
    stockCostValue: items.reduce((s, i) => s + Number(i.stock || 0) * Number(i.cost_price || 0), 0),
    stockRetailValue: items.reduce((s, i) => s + Number(i.stock || 0) * Number(i.selling_price || 0), 0),
    lowOrOut: items.filter((i) => Number(i.stock) <= Number(i.min_stock)).length,
    salesRevenue: Number(sales?.revenue || 0) + Number(projectSales?.revenue || 0),
    salesProfit: Number(sales?.profit || 0),
  };

  return (
    <div className="mx-auto max-w-7xl">
      <LocalBoard items={items} stats={stats} />
    </div>
  );
}
