import { axiosInstance } from "@/lib/axiosInstance";
import type { ConvertRecurringJobPayload } from "../types/convertRecurringJob";

export const convertJobToRecurring = async ({ jobId, payload }: { jobId: string; payload: ConvertRecurringJobPayload }) => {
  if (!jobId.trim()) throw new Error("The job ID is missing.");
  const { data } = await axiosInstance.patch(`/jobs/${encodeURIComponent(jobId)}/convert-to-recurring`, payload);
  if (data?.success === false || ["fail", "failed", "error"].includes(data?.status)) throw new Error(data.message || "Unable to convert this job.");
  return data;
};
