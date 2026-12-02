import { axiosInstance } from "@/lib/axiosInstance";
import type { Review, RatingDistribution } from "@/lib/types/review";
import type { BusinessDto } from "@/features/businesses/types";

export interface PublicUserReviewSummary {
  averageRating?: number;
  averageCommunicationRating?: number | null;
  recommendationPercentage?: number | null;
  totalReviews?: number;
  ratingDistribution?: RatingDistribution;
  ratingBreakdown?: { rating: number; label: string; count: number; percentage: number }[];
}

export interface PublicUserDetails extends PublicUserReviewSummary {
  _id: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  userName?: string | null;
  uniqueId?: string;
  displayImage?: string | null;
  profileImage?: string | null;
  bio?: string;
  isVerified?: boolean;
  level?: string;
  experienceLevel?: string;
  status?: string;
  isPrimeMember?: boolean;
  isProfileComplete?: boolean;
  createdAt?: string;
  updatedAt?: string;
  houseAddress?: string;
  city?: string;
  state?: string;
  country?: string;
  languages?: string[];
  businesses?: BusinessDto[];
  businessesCount?: number;
  completedJobs?: number;
  completedJobsAsArtisan?: number;
  completedJobsAsOwner?: number;
  reviews?: Review[];
  reviewSummary?: PublicUserReviewSummary;
}

export const fetchPublicUser = async (userId: string, signal?: AbortSignal): Promise<PublicUserDetails> => {
  if (!userId.trim()) throw new Error("The user ID is missing.");
  const { data } = await axiosInstance.get<{ data: PublicUserDetails }>(`/auth/user-details/${encodeURIComponent(userId)}`, { signal });
  if (!data?.data || data.data._id !== userId) throw new Error("The user profile response is invalid or belongs to another user.");
  return data.data;
};
