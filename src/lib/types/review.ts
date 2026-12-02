export interface RatingDistribution {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
}

export interface ReviewAuthor {
  fullName?: string;
  userName?: string | null;
  profileImage?: string | null;
  _id?: string;
  displayImage?: string;
  firstName?: string;
  lastName?: string;
}

export interface Review {
  isHelpful?: boolean;
  isNotHelpful?: boolean;
  notHelpfulCount?: number;
  _id?: string;
  rating?: number;
  comment?: string;
  createdAt?: string;
  helpfulCount?: number;
  helpfulUsers?: string[];
  user?: ReviewAuthor;
}

export interface ReviewHelpfulness {
  helpfulCount: number;
  notHelpfulCount: number;
  isHelpful: boolean;
  isNotHelpful: boolean;
}
