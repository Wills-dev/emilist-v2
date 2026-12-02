import type { Review, RatingDistribution } from "@/lib/types/review";
export type ReviewTargetType = "user" | "expert" | "material";
export type ReviewSort = "newest" | "mostRelevant";
export interface TargetReviews {
  target: { id: string; type: ReviewTargetType; name: string; image?: string; [key: string]: unknown };
  averageRating: number;
  averageCommunicationRating: number | null;
  recommendationPercentage: number | null;
  serviceAsSeen?: number | null;
  numberOfRatings?: number;
  totalReviews: number;
  ratingDistribution: RatingDistribution;
  ratingBreakdown: { rating: number; label: string; count: number; percentage: number }[];
  reviews: Review[];
  pagination: { page: number; limit: number; total: number; pages: number; hasNextPage: boolean; hasPreviousPage: boolean };
}
