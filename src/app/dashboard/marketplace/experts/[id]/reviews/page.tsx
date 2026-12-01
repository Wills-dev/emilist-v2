import TargetReviewsPage from "@/features/reviews/components/TargetReviewsPage";
import { createPageMetadata } from "@/lib/seo/metadata";
import DashboardLayout from "@/components/templates/DashboardLayout/DashboardLayout";

export const metadata = createPageMetadata({"title": "Expert Reviews", "description": "Expert Reviews on Emilist.", "index": false});



const DashboardExpertReviewsPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;

  return (
    <DashboardLayout>
      <TargetReviewsPage type="expert" targetId={id} dashboard />
    </DashboardLayout>
  );
};

export default DashboardExpertReviewsPage;
