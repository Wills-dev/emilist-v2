import type { BusinessDto } from "./index";
import type { Review, RatingDistribution } from "@/lib/types/review";

export interface BusinessProfileDto extends BusinessDto {
  userId?: string | { _id: string; level?: string };
  isMuted?: boolean;
  muted?: boolean;
  liked?: boolean;
  isLiked?: boolean;
  completedJobs?: number;
  successfulJobs?: number;
  totalJobs?: number;
  unsuccessfulJobs?: number;
  successRate?: number;
  averageRating?: number;
  totalReviews?: number;
  ratingDistribution?: RatingDistribution;
  reviewSummary?: BusinessReviewSummary;
  experienceLevel?: string;
  availability?: string;
  noticePeriodUnit?: string;
}
export interface BusinessReviewSummary {
  reviews?: Review[];
  averageRating?: number;
  totalReviews?: number;
  numberOfRatings?: number;
  totalComments?: number;
  ratingDistribution?: RatingDistribution;
  averageCommunicationRating?: number | null;
  recommendationPercentage?: number | null;
  ratingBreakdown?: { rating: number; label: string; count: number; percentage: number }[];
}
export interface BusinessProfile {
  business: BusinessProfileDto;
  reviewSummary?: BusinessReviewSummary;
  isCompared?: boolean;
}
