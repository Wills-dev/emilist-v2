import TargetReviewsPage from "@/features/reviews/components/TargetReviewsPage";
import { createPageMetadata } from "@/lib/seo/metadata";
import DashboardLayout from "@/components/templates/DashboardLayout/DashboardLayout";
import { use } from "react";

export const metadata = createPageMetadata({"title": "Material Reviews", "description": "Material Reviews on Emilist.", "index": false});



const DashboardMaterialReviewsPage = ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = use(params);

  return (
    <DashboardLayout>
      <TargetReviewsPage type="material" targetId={id} dashboard />
    </DashboardLayout>
  );
};

export default DashboardMaterialReviewsPage;
