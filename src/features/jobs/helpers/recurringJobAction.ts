import { normalizeJobStatus } from "./manageJobs";
import type { JobDetailsViewModel } from "../types/jobDetails";

export const calendarDay = (date: Date) => {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  return ["year", "month", "day"].map((type) => parts.find((part) => part.type === type)?.value).join("-");
};

type RecurrenceTarget = Pick<JobDetailsViewModel, "jobUrgency" | "endDate" | "isRecurring" | "recurringJobId" | "applications"> & { status?: string; acceptedApplicationId?: string | null };

export const recurringJobAction = (job: RecurrenceTarget, now = new Date()): "convert" | "renew" | null => {
  // A converted source job points to a separate recurring job; never convert it twice.
  if (job.recurringJobId) return null;
  if (job.jobUrgency?.trim().toLowerCase() !== "regularly") {
    const status = normalizeJobStatus(job.status ?? "");
    const accepted = Boolean(job.acceptedApplicationId) || job.applications?.some((item) => ["accepted", "active", "paused", "pause", "unpause", "completed"].includes(normalizeJobStatus(item.status ?? "")));
    return !job.isRecurring && accepted && status && !["draft", "in-review", "cancelled", "canceled"].includes(status) ? "convert" : null;
  }
  if (!job.endDate) return null;
  const end = new Date(job.endDate);
  if (!Number.isFinite(end.getTime()) || !Number.isFinite(now.getTime())) return null;
  // The end date is inclusive; a recurring contract runs through that day.
  return calendarDay(now) > calendarDay(end) ? "renew" : null;
};
