import { requireBusiness } from "@/lib/auth";
import ProjectsList from "../ProjectsList";
import { loadProjectsSummary } from "../page";

export const metadata = { title: "Finished Projects" };

export default async function FinishedProjectsPage() {
  const business = await requireBusiness();
  const { projects, totals } = await loadProjectsSummary(business.id, "FINISHED");
  return (
    <div className="mx-auto max-w-7xl">
      <ProjectsList mode="FINISHED" projects={projects} totals={totals} />
    </div>
  );
}
