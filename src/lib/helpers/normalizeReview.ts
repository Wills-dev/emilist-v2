import type { Review } from "@/lib/types/review";

/** Normalize review aliases shared by detail previews and dedicated review pages. */
export const normalizeReview = (review: Review & { note?: string; reviewedAt?: string }): Review => ({
  ...review,
  comment: review.comment || review.note || "",
  createdAt: review.createdAt || review.reviewedAt,
  user: review.user ? {
    ...review.user,
    displayImage: review.user.displayImage || review.user.profileImage || undefined,
  } : undefined,
});
