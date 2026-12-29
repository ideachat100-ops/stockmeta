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
  const sales = entries.filter((e) => e.kind === "SALE");

  return (
    <div className="mx-auto max-w-7xl">
      <ProjectDetail project={project} expenses={expenses} sales={sales} />
    </div>
  );
}
