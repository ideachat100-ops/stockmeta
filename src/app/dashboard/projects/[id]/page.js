import { notFound } from "next/navigation";
import { requireBusiness } from "@/lib/auth";
import { queryOne, queryAll } from "@/lib/db";
import ProjectDetail from "./ProjectDetail";

export const metadata = { title: "Project Ledger" };

export default async function ProjectDetailPage({ params }) {
  const business = await requireBusiness();
  const { id } = await params;

  const project = await queryOne(
    "SELECT * FROM projects WHERE id = ? AND business_id = ?",
    [Number(id), business.id]
  );
  if (!project) notFound();

  const entries = await queryAll(
    "SELECT * FROM project_entries WHERE project_id = ? AND business_id = ? ORDER BY id DESC",
    [project.id, business.id]
  );

  const expenses = entries.filter((e) => e.kind === "EXPENSE");
  const projectSales = entries
    .filter((e) => e.kind === "SALE")
    .map((s) => ({ ...s, source: "PROJECT" }));

  let localSales = [];
  let localItems = [];
  if (project.connect_local) {
    const [movs, items] = await Promise.all([
      queryAll(
        "SELECT * FROM local_movements WHERE business_id = ? AND type = 'SALE' ORDER BY id DESC",
        [business.id]
      ),
      queryAll("SELECT id, name, unit, stock, selling_price FROM local_items WHERE business_id = ? ORDER BY name", [business.id]),
    ]);
    localItems = items;
    localSales = movs.map((m) => ({
      id: `local-${m.id}`,
      rawId: m.id,
      title: m.item_name,
      amount: Number(m.qty || 0) * Number(m.unit_price || 0),
      qty: m.qty,
      unit: "pcs",
      customer_name: m.customer_name || "Walk-in",
      invoice_no: m.invoice_no,
      entry_date: m.created_at,
      created_at: m.created_at,
      source: "LOCAL",
    }));
  }

  const sales = [...projectSales, ...localSales].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return (
    <div className="mx-auto max-w-7xl">
      <ProjectDetail project={project} expenses={expenses} sales={sales} localItems={localItems} />
    </div>
  );
}
