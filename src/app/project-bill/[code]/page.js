import { notFound } from "next/navigation";
import { queryOne } from "@/lib/db";
import ProjectBillView from "@/components/ProjectBillView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bill" };

export default async function PublicProjectBillPage({ params }) {
  const { code } = await params;
  const shareCode = String(code || "").trim().toUpperCase();

  const sale = await queryOne(
    "SELECT * FROM project_entries WHERE share_code = ? AND kind = 'SALE'",
    [shareCode]
  );
  if (!sale) notFound();

  const [business, project] = await Promise.all([
    queryOne("SELECT id, name, slug, tagline, logo, address, phone FROM businesses WHERE id = ?", [sale.business_id]),
    queryOne("SELECT id, name FROM projects WHERE id = ?", [sale.project_id]),
  ]);
  if (!business || !project) notFound();

  return (
    <ProjectBillView
      business={business}
      project={project}
      sale={sale}
      backHref={`/${business.slug}`}
    />
  );
}
