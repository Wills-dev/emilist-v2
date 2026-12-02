import BackButton from "@/components/atoms/BackButton/BackButton";
import Container from "@/components/atoms/Container/Container";
import EmptyState from "@/components/molecules/EmptyState/EmptyState";
import { routes } from "@/lib/helpers/routes";
import TargetReviewsPage from "./TargetReviewsPage";

export default function JobOwnerReviewsPage({ jobId, ownerId }: { jobId: string; ownerId?: string }) {
  if (!ownerId?.trim()) return <Container variant="small" className="space-y-4 py-6">
    <BackButton href={routes.dashboardLinks.marketplaceJobInfo(jobId)} isDashboard />
    <EmptyState title="Reviews unavailable" description="Open the job and select its reviews to continue." />
  </Container>;
  return <TargetReviewsPage type="user" targetId={ownerId.trim()} dashboard profileHref={routes.dashboardLinks.employerProfile(ownerId.trim(), jobId)} backHref={routes.dashboardLinks.marketplaceJobInfo(jobId)} />;
}
