"use client";

import CommentWrapper from "@/components/molecules/CommentWrapper/CommentWrapper";
import RatingSummary from "@/components/molecules/RatingSummary/RatingSummary";
import ReviewBreakdown from "@/components/molecules/ReviewBreakdown/ReviewBreakdown";
import { useState } from "react";
import { normalizeReview } from "@/lib/helpers/normalizeReview";
import type { ProductReviewResponse } from "../../types";

const MaterialReviewSummary = ({
  data,
  reviewLink,
  variant = "primary",
}: {
  data: Pick<ProductReviewResponse, "averageRating" | "numberOfRatings" | "ratingDistribution" | "reviewsData">;
  reviewLink: string;
  variant?: "primary" | "tertiary";
}) => {
  const [search, setSearch] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const preview = (data.reviewsData ?? []).slice(0, 3).map(normalizeReview);
  const reviews = preview.filter((review) =>
    `${review.comment ?? ""} ${review.user?.fullName ?? ""} ${review.user?.firstName ?? ""} ${review.user?.lastName ?? ""}`
      .toLowerCase().includes(submittedQuery.toLowerCase()),
  );

  return (
    <div className="max-w-96.75 w-full">
      <div className="space-y-6">
        <ReviewBreakdown
          totalReviews={data.numberOfRatings ?? 0}
          reviewBreakdown={data.ratingDistribution}
        />
        <RatingSummary
          title="Merchant Rating"
          rating={data.averageRating ?? 0}
          variant={variant}
        />
        <CommentWrapper
          totalComments={
            submittedQuery
              ? reviews.length
              : data.numberOfRatings ?? 0
          }
          variant="small"
          onSubmit={(value = search) => setSubmittedQuery(value.trim())}
          setSearch={setSearch}
          link={reviewLink}
          reviews={reviews}
          sectionVariant={variant}
        />
      </div>
    </div>
  );
};

export default MaterialReviewSummary;
