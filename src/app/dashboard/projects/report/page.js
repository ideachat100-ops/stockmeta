import { notFound } from "next/navigation";
import { requireBusiness } from "@/lib/auth";
import { queryOne, queryAll } from "@/lib/db";
import ProjectReportView from "@/components/ProjectReportView";

export const metadata = { title: "Project Report" };

export default async function ProjectReportPage({ searchParams }) {
  const business = await requireBusiness();
  const sp = await searchParams;
  const projectIdParam = String(sp?.projectId || "ALL");
  const type = ["EXPENSES", "SALES", "COMBINED"].includes(sp?.type) ? sp.type : "COMBINED";

  let projectLabel = "All Finished Projects";
  let projectDate = "";
  let expenses = [];
  let sales = [];

  if (projectIdParam !== "ALL") {
    const pid = Number(projectIdParam);
    const project = await queryOne(
      "SELECT * FROM projects WHERE id = ? AND business_id = ?",
      [pid, business.id]
    );
    if (!project) notFound();

    projectLabel = project.name;
    projectDate = project.project_date;

    const entries = await queryAll(
      "SELECT * FROM project_entries WHERE project_id = ? AND business_id = ? ORDER BY id ASC",
      [project.id, business.id]
    );
    expenses = entries.filter((e) => e.kind === "EXPENSE");
    sales = entries.filter((e) => e.kind === "SALE");

    if (project.connect_local) {
      const movs = await queryAll(
        "SELECT * FROM local_movements WHERE business_id = ? AND type = 'SALE' ORDER BY id ASC",
        [business.id]
      );
      sales = [
        ...sales,
        ...movs.map((m) => ({
          id: `local-${m.id}`,
          title: `${m.item_name} (Local Stock)`,
          amount: Number(m.qty || 0) * Number(m.unit_price || 0),
          qty: m.qty,
          unit: "pcs",
          customer_name: m.customer_name || "Walk-in",
          entry_date: m.created_at,
          created_at: m.created_at,
        })),
      ];
    }
  } else {
    const finished = await queryAll(
      "SELECT * FROM projects WHERE business_id = ? AND status = 'FINISHED' ORDER BY id DESC",
      [business.id]
    );
    const ids = finished.map((p) => p.id);
    if (ids.length) {
      const entries = await queryAll(
        `SELECT e.*, p.name AS project_name
         FROM project_entries e JOIN projects p ON p.id = e.project_id
         WHERE e.business_id = ? AND e.project_id IN (${ids.map(() => "?").join(",")})
         ORDER BY e.id ASC`,
        [business.id, ...ids]
      );
      expenses = entries.filter((e) => e.kind === "EXPENSE");
      sales = entries.filter((e) => e.kind === "SALE");

      if (finished.some((p) => p.connect_local)) {
        const movs = await queryAll(
          "SELECT * FROM local_movements WHERE business_id = ? AND type = 'SALE' ORDER BY id ASC",
          [business.id]
        );
        sales = [
          ...sales,
          ...movs.map((m) => ({
            id: `local-${m.id}`,
            title: `${m.item_name} (Local Stock)`,
            amount: Number(m.qty || 0) * Number(m.unit_price || 0),
            qty: m.qty,
            unit: "pcs",
            customer_name: m.customer_name || "Walk-in",
            entry_date: m.created_at,
            created_at: m.created_at,
          })),
        ];
      }
    }
  }

  return (
    <ProjectReportView
      business={business}
      projectLabel={projectLabel}
      projectDate={projectDate}
      type={type}
      expenses={expenses}
      sales={sales}
      backHref="/dashboard/projects/finished"
    />
  );
}
