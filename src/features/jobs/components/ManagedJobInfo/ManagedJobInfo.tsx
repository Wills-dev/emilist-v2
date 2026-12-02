"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams, usePathname, useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import Container from "@/components/atoms/Container/Container";
import { routes } from "@/lib/helpers/routes";
import { useStore } from "@/store/authStore";
import { useApplicationDetails } from "../../hooks/useApplicationDetails";
import { getApplicationAttention } from "../../helpers/applicationAttention";
import { useManagedJobActions } from "../../hooks/useManagedJobActions";
import DisputeModal from "@/features/support/components/DisputeModal/DisputeModal";
import ReviewJobOwnerModal from "../ReviewJobOwnerModal/ReviewJobOwnerModal";
import JobPaymentModal from "../JobPaymentModal/JobPaymentModal";
import JobPlaybackConfirmation from "../JobPlaybackConfirmation/JobPlaybackConfirmation";
import CompleteMilestoneModal from "../CompleteMilestoneModal/CompleteMilestoneModal";
import ConvertRecurringJobModal from "../ConvertRecurringJobModal/ConvertRecurringJobModal";
import ModalWrapper from "@/components/atoms/ModalWrapper/ModalWrapper";
import Button from "@/components/atoms/Button/Button";
import { jobOwnerReviewAction, removeJobOwnerReviewAction } from "../../helpers/jobOwnerReviewAction";
import { recurringJobAction } from "../../helpers/recurringJobAction";
import { useGetJobById } from "../../hooks/useGetJobById";
import {
  resolveManageJobsTab,
  normalizeJobStatus,
} from "../../helpers/manageJobs";
import {
  isManagedJobInProgress,
  jobActionLabels,
} from "../../helpers/jobManagement";
import type {
  JobInvoice,
  JobAction,
  JobInfoTab,
  ManagedJob,
} from "../../types/jobManagement";
import ManagedJobSkeleton from "./ManagedJobSkeleton/ManagedJobSkeleton";
import JobMilestoneInfo from "../JobMilestoneInfo/JobMilestoneInfo";
import ManagedJobSummary from "./ManagedJobSummary/ManagedJobSummary";
import JobApplicantsPanel from "./JobApplicantsPanel/JobApplicantsPanel";
import JobInvoicesPanel from "./JobInvoicesPanel/JobInvoicesPanel";
import MyApplicationPanel from "../MyApplicationPanel/MyApplicationPanel";
import JobPaymentsPanel from "./JobPaymentsPanel/JobPaymentsPanel";

// Kept separate from fetching so owner/artisan layouts can share the same view.
export function ManagedJobInfoView({
  job,
  isOwner,
  backHref,
  onAction,
  selectedSection,
  onSectionChange,
  originTab = "listed",
}: {
  selectedSection?: JobInfoTab;
  onSectionChange?: (tab: JobInfoTab) => void;
  originTab?: string;
  job: ManagedJob;
  isOwner: boolean;
  backHref: string;
  onAction: (action: JobAction, milestoneId?: string) => void;
}) {
  const trackApplication = !isOwner && !isManagedJobInProgress(job.status) && Boolean(job.applicationId) && job.type?.trim().toLowerCase() === "biddable";
  const applicationQuery = useApplicationDetails(job.applicationId ?? "", job.id, { enabled: trackApplication, refetchInterval: 30 * 1000 });
  const applicationAttention = getApplicationAttention(trackApplication ? applicationQuery.data : undefined);
  const applicationMessage = trackApplication
    ? applicationQuery.isPending ? "Checking application updates…" : applicationQuery.isError ? "Application updates unavailable. Open My Application to retry." : applicationAttention.message
    : undefined;
  const [disputeInvoice, setDisputeInvoice] = useState<JobInvoice | null>(null);
  const [paymentInvoice, setPaymentInvoice] = useState<JobInvoice | null>(null);
  const [localTab, setLocalTab] = useState<JobInfoTab>("details");
  const selectedTab = selectedSection ?? localTab;
  const setSelectedTab = (tab: JobInfoTab) => {
    setLocalTab(tab);
    onSectionChange?.(tab);
  };
  const inProgress = isManagedJobInProgress(job.status);
  const recurrenceAction = recurringJobAction(job);
  const tabs: { id: JobInfoTab; label: string }[] = [
    {
      id: "details",
      label:
        !isOwner && normalizeJobStatus(job.status) === "in-review"
          ? "Job Terms"
          : "Job Details",
    },
    ...(inProgress
      ? [
          { id: "invoices" as const, label: "Invoices" },
          { id: "payments" as const, label: "Payments" },
        ]
      : []),
    ...(isOwner ? [{ id: "applicants" as const, label: "Applicants" }] : []),
    ...(!isOwner && (Boolean(job.applicationId) || normalizeJobStatus(job.status) === "applied") && job.type?.trim().toLowerCase() === "biddable" ? [{ id: "application" as const, label: "My Application" }] : []),
  ];
  const tab = tabs.some((item) => item.id === selectedTab)
    ? selectedTab
    : "details";
  return (
    <Container variant="small" className="py-4">
      {disputeInvoice && <DisputeModal key={`dispute-${disputeInvoice.id}`} jobId={job.id} invoice={disputeInvoice} isOwner={isOwner} onClose={() => setDisputeInvoice(null)} />}
      {isOwner && paymentInvoice && (
        <JobPaymentModal key={paymentInvoice.id} jobId={job.id} invoice={paymentInvoice} onClose={() => setPaymentInvoice(null)} />
      )}
      <div
        className={`grid min-w-0 items-start gap-4 ${tab === "details" ? "xl:grid-cols-[minmax(0,1fr)_minmax(280px,32%)]" : "grid-cols-1"}`}
      >
        <main className="min-w-0 space-y-4">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs text-[#707471] hover:text-[#18A154]"
          >
            <ChevronLeft className="size-4" />
            Back
          </Link>
          <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-[#E2E8ED]">
            <nav aria-label="Job information" className="flex gap-5">
              {tabs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-current={tab === item.id ? "page" : undefined}
                  onClick={() => setSelectedTab(item.id)}
                  className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-1 py-3 text-sm ${item.id === "application" && applicationAttention.requiresResponse ? "motion-safe:animate-pulse text-[#18A154]" : ""} ${tab === item.id ? "border-[#25C269] text-[#00A63E]" : "border-transparent text-[#707471] hover:text-[#18A154]"}`}
                >
                  {item.label}
                  {item.id === "application" && applicationAttention.requiresResponse && <span className="relative flex size-2" aria-label="Counteroffer awaiting your response"><span aria-hidden="true" className="absolute inline-flex size-full rounded-full bg-[#25C269] opacity-75 motion-safe:animate-ping" /><span aria-hidden="true" className="relative inline-flex size-2 rounded-full bg-[#18A154]" /></span>}
                  {item.id === "applicants" && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === item.id ? "bg-[#25C269] text-white" : "bg-[#EDEEF0] text-[#4F5D75]"}`}
                    >
                      {job.applicants}
                    </span>
                  )}
                </button>
              ))}
            </nav>
            {normalizeJobStatus(job.status) === "completed" && !job.hasReviewedJobOwner && !isOwner && tab === "details" && (
              <button
                type="button"
                onClick={() => onAction("rate-employer")}
                className="py-2 text-xs text-[#6667FF] underline"
              >
                Rate job owner →
              </button>
            )}
            {inProgress && isOwner && tab === "details" && recurrenceAction && (
              <div className="hidden gap-4 py-2 text-xs xl:flex">
                <button
                  type="button"
                  onClick={() => onAction(recurrenceAction)}
                  className="text-[#6667FF] underline"
                >
                  {jobActionLabels[recurrenceAction]} →
                </button>
              </div>
            )}
          </div>
          {tab === "details" && (
            <ManagedJobSummary
              job={job}
              originTab={originTab}
              isOwner={isOwner}
              onAction={onAction}
              applicationMessage={applicationMessage}
              onReviewApplicants={() => setSelectedTab("applicants")}
            />
          )}
          {tab === "applicants" && isOwner && (
            <JobApplicantsPanel
              ownerId={job.ownerId}
              jobType={job.type}
              jobStatus={job.status}
              acceptedApplicationId={job.acceptedApplicationId || job.applications?.find((application) => ["accepted", "active", "paused", "pause"].includes(application.status?.trim().toLowerCase() ?? ""))?._id}
              milestoneIds={job.milestones.map((milestone) => milestone.id)}
              jobId={job.id}
              budget={job.price}
              currency={job.currency}
              originTab={originTab}
            />
          )}
          {tab === "application" && <MyApplicationPanel job={job} />}
          {tab === "invoices" && <JobInvoicesPanel onRaiseDispute={setDisputeInvoice} invoices={job.invoices} canPay={isOwner} onMakePayment={isOwner ? setPaymentInvoice : undefined} />}
          {tab === "payments" && <JobPaymentsPanel onRaiseDispute={setDisputeInvoice} payments={job.payments} invoices={job.invoices} canPay={isOwner} onMakePayment={isOwner ? setPaymentInvoice : undefined} />}
        </main>
        {tab === "details" && (
          <aside className="min-w-0">
            <JobMilestoneInfo
              variant="dashboard"
              managed
              milestones={job.milestones}
              onComplete={
                !isOwner && normalizeJobStatus(job.status) === "active"
                  ? (id) => onAction("complete-milestone", id)
                  : undefined
              }
              onReview={isOwner ? (id) => onAction("review", id) : undefined}
            />
            {!isOwner && normalizeJobStatus(job.status) === "rejected" && (
              <section className="mt-4 border border-[#EDEEF0] bg-[#F9F9F9] p-4">
                <div className="space-y-3 rounded-lg bg-white p-4 text-sm text-[#707471]">
                  <h2 className="text-[#FF547D]">Applicant Feedback</h2>
                  {job.applicationFeedback?.length ? (
                    job.applicationFeedback.map((reason) => (
                      <p key={reason}>{reason}</p>
                    ))
                  ) : (
                    <p>No feedback provided.</p>
                  )}
                </div>
              </section>
            )}
          </aside>
        )}
      </div>
    </Container>
  );
}

export default function ManagedJobInfo({ jobId }: { jobId: string }) {
  const searchParams = useSearchParams();
  const reviewQuery = searchParams.get("action") === "job-owner-review";
  const { data: job, isPending, isError, isFetchedAfterMount, refetch } = useGetJobById(jobId, { refreshOnMount: reviewQuery });
  const currentUserId = useStore((state) => state.currentUser?._id);
  const router = useRouter();
  const pathname = usePathname();
  const section = searchParams.get("section");
  const selectedSection: JobInfoTab =
    section === "applicants" || section === "invoices" || section === "payments" || section === "application"
      ? section
      : "details";
  const onSectionChange = (nextSection: JobInfoTab) => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextSection === "details") params.delete("section");
    else params.set("section", nextSection);
    router.replace(`${pathname}${params.size ? `?${params}` : ""}`, {
      scroll: false,
    });
  };
  const tab = resolveManageJobsTab(searchParams.get("tab"));
  const backHref = routes.dashboardLinks.jobsTab(tab);
  const jobActions = useManagedJobActions(job);
  const [dismissedReviewAction, setDismissedReviewAction] = useState<{ key: string; params: typeof searchParams } | null>(null);
  const reviewActionKey = `${jobId}:${currentUserId}:${searchParams.toString()}`;
  const dismissed = dismissedReviewAction?.key === reviewActionKey && dismissedReviewAction.params === searchParams;
  const queryReview = isFetchedAfterMount && !dismissed ? jobOwnerReviewAction(searchParams.get("action"), job, currentUserId) : null;
  const closeOwnerReview = () => {
    jobActions.closeOwnerReview();
    if (reviewQuery) {
      setDismissedReviewAction({ key: reviewActionKey, params: searchParams });
      router.replace(removeJobOwnerReviewAction(window.location.href), { scroll: false });
    }
  };
  if (isPending) return <ManagedJobSkeleton section={selectedSection} />;
  if (isError || !job)
    return (
      <div className="space-y-4 p-8 text-center text-sm">
        <Link href={backHref} className="text-[#18A154] underline">
          Back to jobs
        </Link>
        <p>We could not load this job.</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="text-[#18A154] underline"
        >
          Try again
        </button>
      </div>
    );
  return (
    <>
    <ManagedJobInfoView
      key={job.id}
      originTab={tab}
      selectedSection={selectedSection}
      onSectionChange={onSectionChange}
      job={job}
      isOwner={Boolean(currentUserId && currentUserId === job.ownerId)}
      backHref={backHref}
      onAction={jobActions.handleAction}
    />
    {(queryReview === "review" || (jobActions.reviewOwnerOpen && queryReview !== "already-reviewed")) && <ReviewJobOwnerModal key={`owner-review-${job.id}`} job={job} onClose={closeOwnerReview} />}
    {jobActions.convertRecurringOpen && <ConvertRecurringJobModal key={`convert-recurring-${job.id}`} job={job} mode={jobActions.recurringMode} onClose={jobActions.closeConvertRecurring} />}
    {queryReview === "already-reviewed" && <ModalWrapper open title="Review Already Submitted" description="You’ve already sent a review for this job owner. Thank you for sharing your experience." onClose={(open) => { if (!open) closeOwnerReview(); }} className="max-w-md!">
      <div className="flex justify-end pt-5"><Button variant="primary" className="h-11" onClick={closeOwnerReview}>Close</Button></div>
    </ModalWrapper>}
    {jobActions.playbackAction && <JobPlaybackConfirmation action={jobActions.playbackAction} jobTitle={job.title} busy={jobActions.isUpdatingPlayback} onConfirm={jobActions.confirmPlayback} onClose={jobActions.closePlaybackConfirmation} />}
    {jobActions.completionMilestone && (
      <CompleteMilestoneModal
        key={jobActions.completionMilestone.id}
        jobId={job.id}
        milestoneId={jobActions.completionMilestone.id}
        currency={jobActions.completionMilestone.currency || job.currency}
        onClose={jobActions.closeCompleteMilestone}
      />
    )}
    </>
  );
}
