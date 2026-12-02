import { routes } from "@/lib/helpers/routes";
import TargetReviewsPage from "@/features/reviews/components/TargetReviewsPage";
import { createPageMetadata } from "@/lib/seo/metadata";
import DashboardLayout from "@/components/templates/DashboardLayout/DashboardLayout";
import { resolveManageJobsTab } from "@/features/jobs/helpers/manageJobs";

export const metadata = createPageMetadata({"title": "Applicant Reviews", "description": "Applicant Reviews on Emilist.", "index": false});



export default async function JobApplicantReviewsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; expertId: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const [{ id, expertId }, query] = await Promise.all([params, searchParams]);
  const tab = resolveManageJobsTab(
    typeof query.tab === "string" ? query.tab : undefined,
  );
  return (
    <DashboardLayout>
      <TargetReviewsPage type="expert" targetId={expertId} dashboard profileHref={routes.dashboardLinks.jobApplicantInfo(id, expertId, tab)} />
    </DashboardLayout>
  );
}
