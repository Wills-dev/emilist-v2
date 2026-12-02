import { normalizeJobStatus } from "./manageJobs";
import { recurringJobAction } from "./recurringJobAction";
import type { JobsByStatusItemDto } from "../types/manageJobs";

export type CompletedJobAction = "review" | "convert" | "renew";

export const completedJobActions = (job: JobsByStatusItemDto, userId?: string): CompletedJobAction[] => {
  if (!userId || normalizeJobStatus(job.status) !== "completed") return [];
  const ownerId = typeof job.userId === "string" ? job.userId : job.userId?._id;
  if (!ownerId) return [];
  if (ownerId === userId) {
    const action = recurringJobAction(job);
    // Completed-list responses may omit assignment details; validate them when the form opens.
    if (!action && !job.isRecurring && !job.recurringJobId && job.jobUrgency !== "regularly" && job.acceptedApplicationId === undefined && !job.applications?.length) return ["convert"];
    return action ? [action] : [];
  }
  if (job.hasReviewedJobOwner) return [];
  const accepted = job.applications?.find((application) =>
    (job.acceptedApplicationId && application._id === job.acceptedApplicationId) ||
    ["accepted", "active", "completed", "paused"].includes(normalizeJobStatus(application.status ?? "")),
  );
  const artisanId = typeof accepted?.user === "string" ? accepted.user : accepted?.user?._id;
  // This list is scoped to the user's jobs. Recheck assignment against fresh details on click.
  return !artisanId || artisanId === userId ? ["review"] : [];
};
