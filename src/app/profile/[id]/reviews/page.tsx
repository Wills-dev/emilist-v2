import MainLayout from "@/components/templates/MainLayout/MainLayout";
import TargetReviewsPage from "@/features/reviews/components/TargetReviewsPage";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({ title: "User Reviews", description: "Reviews of this user on Emilist.", index: false });

export default async function UserReviewsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MainLayout><TargetReviewsPage type="user" targetId={id} /></MainLayout>;
}
