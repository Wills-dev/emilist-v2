"use client";
import { useGetJobById } from "@/features/jobs/hooks/useGetJobById";
import ProfileSkeleton from "@/features/profiles/components/ProfileSkeleton/ProfileSkeleton";
import EmptyState from "@/components/molecules/EmptyState/EmptyState";
import { routes } from "@/lib/helpers/routes";
import TargetReviewsPage from "./TargetReviewsPage";

export default function JobOwnerReviewsPage({ jobId }: { jobId: string }) {
  const job = useGetJobById(jobId);
  if (job.isPending) return <ProfileSkeleton dashboard reviewsPage />;
  if (job.isError || !job.data?.ownerId) return <EmptyState title="Unable to load job owner" description="Please try again." actionLabel="Try again" onAction={() => void job.refetch()} />;
  return <TargetReviewsPage type="user" targetId={job.data.ownerId} dashboard profileHref={routes.dashboardLinks.employerProfile(job.data.ownerId, jobId)} />;
}
