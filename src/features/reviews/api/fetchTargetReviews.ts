import { axiosInstance } from "@/lib/axiosInstance";
import { normalizeReview } from "@/lib/helpers/normalizeReview";
import type { TargetReviews, ReviewTargetType, ReviewSort } from "../types";

export const fetchTargetReviews = async ({ type, targetId, page = 1, limit = 10, sortBy = "newest" }: { type: ReviewTargetType; targetId: string; page?: number; limit?: number; sortBy?: ReviewSort }, signal?: AbortSignal): Promise<TargetReviews> => {
  if (!["user", "expert", "material"].includes(type) || !targetId.trim()) throw new Error("Select a valid review target.");
  const { data } = await axiosInstance.get<{ data: TargetReviews }>(`/reviews/${type}/${encodeURIComponent(targetId)}`, { params: { page, limit, sortBy }, signal });
  const result = data?.data;
  if (!result || result.target?.id !== targetId || result.target.type !== type || !Array.isArray(result.reviews) || !Number.isFinite(result.averageRating) || !Number.isFinite(result.totalReviews) || !result.pagination || !Number.isInteger(result.pagination.page) || result.pagination.page < 1 || !Number.isInteger(result.pagination.pages) || result.pagination.pages < 0) throw new Error("Unable to read the reviews response.");
  return {
    ...result,
    reviews: result.reviews.map(normalizeReview),
  };
};
