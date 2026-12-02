import type { ReviewHelpfulness } from "@/lib/types/review";

/** Update the matching review across detail previews and paginated review lists. */
export const updateReviewHelpfulness = (data: unknown, reviewId: string, vote: ReviewHelpfulness): unknown => {
  if (!data || typeof data !== "object") return data;
  if (Array.isArray(data)) {
    const updated = data.map((item) => updateReviewHelpfulness(item, reviewId, vote));
    return updated.some((item, index) => item !== data[index]) ? updated : data;
  }
  const item = data as Record<string, unknown>;
  if (item._id === reviewId) return { ...item, ...vote };
  let result = item;
  for (const key of ["reviews", "reviewsData", "product", "pages"]) {
    if (!(key in item)) continue;
    const updated = updateReviewHelpfulness(item[key], reviewId, vote);
    if (updated !== item[key]) result = { ...result, [key]: updated };
  }
  return result;
};
