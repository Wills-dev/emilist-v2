import { createPageMetadata } from "@/lib/seo/metadata";
import DashboardLayout from "@/components/templates/DashboardLayout/DashboardLayout";
import JobOwnerReviewsPage from "@/features/reviews/components/JobOwnerReviewsPage";

export const metadata = createPageMetadata({"title": "Job Reviews", "description": "Job Reviews on Emilist.", "index": false});



const DashboardJobReviewsPage = async ({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ownerId?: string | string[] }>;
}) => {
  const { id } = await params;
  const query = await searchParams;
  const ownerId = typeof query.ownerId === "string" ? query.ownerId.trim() : undefined;

  return (
    <DashboardLayout>
      <JobOwnerReviewsPage jobId={id} ownerId={ownerId} />
    </DashboardLayout>
  );
};

export default DashboardJobReviewsPage;
