import { requireBusiness } from "@/lib/auth";
import { queryAll, queryOne } from "@/lib/db";
import ProjectsList from "./ProjectsList";

export const metadata = { title: "Active Projects" };

export async function loadProjectsSummary(businessId, status) {
  const projects = await queryAll(
    `SELECT p.*,
      COALESCE(SUM(CASE WHEN e.kind = 'EXPENSE' THEN e.amount END), 0) AS expense_total,
      COALESCE(SUM(CASE WHEN e.kind = 'SALE' THEN e.amount END), 0) AS sales_total,
      SUM(CASE WHEN e.kind = 'EXPENSE' THEN 1 ELSE 0 END) AS expense_count,
      SUM(CASE WHEN e.kind = 'SALE' THEN 1 ELSE 0 END) AS sale_count
     FROM projects p
     LEFT JOIN project_entries e ON e.project_id = p.id
     WHERE p.business_id = ? AND p.status = ?
     GROUP BY p.id
     ORDER BY p.id DESC`,
    [businessId, status]
  );

  const counts = await queryOne(
    `SELECT
      COUNT(*) AS totalProjects,
      SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) AS activeCount,
      SUM(CASE WHEN status = 'FINISHED' THEN 1 ELSE 0 END) AS finishedCount
     FROM projects WHERE business_id = ?`,
    [businessId]
  );

  const entryTotals = await queryOne(
    `SELECT
      COALESCE(SUM(CASE WHEN kind = 'EXPENSE' THEN amount END), 0) AS totalExpenses,
      COALESCE(SUM(CASE WHEN kind = 'SALE' THEN amount END), 0) AS totalSales
     FROM project_entries WHERE business_id = ?`,
    [businessId]
  );

  const totalExpenses = Number(entryTotals?.totalExpenses || 0);
  const totalSales = Number(entryTotals?.totalSales || 0);

  return {
    projects,
    totals: {
      totalProjects: Number(counts?.totalProjects || 0),
      activeCount: Number(counts?.activeCount || 0),
      finishedCount: Number(counts?.finishedCount || 0),
      totalExpenses,
      totalSales,
      netProfit: totalSales - totalExpenses,
    },
  };
}

export default async function ActiveProjectsPage() {
  const business = await requireBusiness();
  const { projects, totals } = await loadProjectsSummary(business.id, "ACTIVE");
  return (
    <div className="mx-auto max-w-7xl">
      <ProjectsList mode="ACTIVE" projects={projects} totals={totals} />
    </div>
  );
}
