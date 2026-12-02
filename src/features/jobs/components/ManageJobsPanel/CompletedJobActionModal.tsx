"use client";

import Button from "@/components/atoms/Button/Button";
import ModalWrapper from "@/components/atoms/ModalWrapper/ModalWrapper";
import { useStore } from "@/store/authStore";
import { useGetJobById } from "../../hooks/useGetJobById";
import { jobOwnerReviewAction } from "../../helpers/jobOwnerReviewAction";
import { normalizeJobStatus } from "../../helpers/manageJobs";
import { recurringJobAction } from "../../helpers/recurringJobAction";
import ReviewJobOwnerModal from "../ReviewJobOwnerModal/ReviewJobOwnerModal";
import ConvertRecurringJobModal from "../ConvertRecurringJobModal/ConvertRecurringJobModal";
import type { CompletedJobAction } from "../../helpers/completedJobActions";

export default function CompletedJobActionModal({ jobId, action, onClose }: { jobId: string; action: CompletedJobAction; onClose: () => void }) {
  // Mount only after a menu action is selected; table rows do not fetch job details.
  const query = useGetJobById(jobId, { refreshOnMount: true });
  const userId = useStore((state) => state.currentUser?._id);
  const ready = query.isFetchedAfterMount && !query.isFetching;
  const job = query.data;
  let message = "Checking the latest job details…";
  if (query.isError) message = "Unable to load this job. Please try again.";
  else if (ready && job) {
    const completed = normalizeJobStatus(job.status) === "completed";
    const reviewAction = completed ? jobOwnerReviewAction("job-owner-review", job, userId) : null;
    if (action === "review" && reviewAction === "review") return <ReviewJobOwnerModal job={job} onClose={onClose} />;
    if (action !== "review" && completed && userId === job.ownerId && recurringJobAction(job) === action) return <ConvertRecurringJobModal job={job} mode={action} onClose={onClose} />;
    message = action === "review" && reviewAction === "already-reviewed"
      ? "You’ve already sent a review for this job owner. Thank you for sharing your experience."
      : "This action is no longer available for this job. Review the latest job details.";
  }
  return <ModalWrapper open onClose={(open) => { if (!open) onClose(); }} title={action === "review" ? "Leave a Review" : action === "renew" ? "Renew Recurring Job" : "Convert to Recurring Job"} className="max-w-md!">
    <p role="status" className="py-5 text-sm text-[#707471]">{message}</p>
    <div className="flex justify-end gap-3 border-t border-[#ECECEC] pt-4">
      {query.isError && <Button type="button" variant="primary" className="h-11" onClick={() => void query.refetch()}>Try again</Button>}
      <Button type="button" variant="default" className="h-11" onClick={onClose}>Close</Button>
    </div>
  </ModalWrapper>;
}
