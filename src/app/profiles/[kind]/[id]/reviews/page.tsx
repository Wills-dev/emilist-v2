import TargetReviewsPage from "@/features/reviews/components/TargetReviewsPage";
import { profileMetadata } from "@/lib/seo/resourceMetadata";
import ProfileSkeleton from "@/features/profiles/components/ProfileSkeleton/ProfileSkeleton";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import MainLayout from "@/components/templates/MainLayout/MainLayout";

export async function generateMetadata({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  return profileMetadata(kind, id, true);
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind, id } = await params;
  if (kind !== "artisan" && kind !== "employer" && kind !== "merchant")
    notFound();
  return (
    <MainLayout>
      <Suspense
        fallback={<ProfileSkeleton reviewsPage artisan={kind === "artisan"} />}
      >
        <TargetReviewsPage type={kind === "artisan" ? "expert" : "user"} targetId={id} />
      </Suspense>
    </MainLayout>
  );
}
