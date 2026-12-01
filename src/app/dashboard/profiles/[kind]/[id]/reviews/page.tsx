import TargetReviewsPage from "@/features/reviews/components/TargetReviewsPage";
import { createPageMetadata } from "@/lib/seo/metadata";
import ProfileSkeleton from "@/features/profiles/components/ProfileSkeleton/ProfileSkeleton";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import DashboardLayout from "@/components/templates/DashboardLayout/DashboardLayout";

export const metadata = createPageMetadata({"title": "Profile Reviews", "description": "Profile Reviews on Emilist.", "index": false});



export default async function ProfilePage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind, id } = await params;
  if (kind !== "artisan" && kind !== "employer" && kind !== "merchant")
    notFound();
  return (
    <DashboardLayout>
      <Suspense
        fallback={
          <ProfileSkeleton dashboard reviewsPage artisan={kind === "artisan"} />
        }
      >
        <TargetReviewsPage type={kind === "artisan" ? "expert" : "user"} targetId={id} dashboard />
      </Suspense>
    </DashboardLayout>
  );
}
