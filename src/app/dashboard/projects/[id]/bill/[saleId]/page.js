import { notFound } from "next/navigation";
import { requireBusiness } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import ProjectBillView from "@/components/ProjectBillView";

export const metadata = { title: "Project Sale Bill" };

export default async function ProjectSaleBillPage({ params }) {
  const business = await requireBusiness();
  const { id, saleId } = await params;

  const project = await queryOne(
    "SELECT id, name FROM projects WHERE id = ? AND business_id = ?",
    [Number(id), business.id]
  );
  if (!project) notFound();

  const sale = await queryOne(
    "SELECT * FROM project_entries WHERE id = ? AND project_id = ? AND business_id = ? AND kind = 'SALE'",
    [Number(saleId), project.id, business.id]
  );
  if (!sale) notFound();

  return (
    <ProjectBillView
      business={business}
      project={project}
      sale={sale}
      backHref={`/dashboard/projects/${project.id}`}
    />
  );
}
