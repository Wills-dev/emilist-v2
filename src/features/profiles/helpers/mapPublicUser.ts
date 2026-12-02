import type { PublicUserDetails } from "../api/fetchPublicUser";
import type { PersonProfile, ProfileKind } from "../types";
import { normalizeReview } from "@/lib/helpers/normalizeReview";

export const mapPublicUser = (user: PublicUserDetails, kind: ProfileKind): PersonProfile => ({
  id: user._id,
  kind,
  name: user.fullName?.trim() || [user.firstName?.trim(), user.lastName?.trim()].filter(Boolean).join(" ") || user.userName?.trim() || user.uniqueId || "User",
  image: user.displayImage || user.profileImage || undefined,
  username: user.userName || user.uniqueId,
  bio: user.bio,
  verified: user.isVerified,
  activityCount: kind === "employer" ? user.completedJobsAsOwner : kind === "merchant" ? user.businessesCount : user.completedJobs,
  activityLabel: kind === "merchant" ? "Businesses" : "Jobs completed",
  rating: user.reviewSummary?.averageRating ?? user.averageRating,
  reviewCount: user.reviewSummary?.totalReviews ?? user.totalReviews,
  distribution: user.reviewSummary?.ratingDistribution ?? user.ratingDistribution,
  reviews: Array.isArray(user.reviews) ? user.reviews.map(normalizeReview) : undefined,
});
