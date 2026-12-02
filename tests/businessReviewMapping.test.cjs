/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const load = require("./helpers/loadSource.cjs");
const normalize = load("src/lib/helpers/normalizeReview.ts");
const { mapBusinessExpertDetails } = load("src/features/businesses/helpers/mapBusinessExpertDetails.ts", {
  "@/features/settings/helpers/formatNoticePeriod": { formatNoticePeriod: (value) => value },
  "@/features/businesses/helpers/mapBusiness": load("src/features/businesses/helpers/mapBusiness.ts"),
  "@/lib/helpers/normalizeReview": normalize,
});
const distribution = { 1: 0, 2: 0, 3: 0, 4: 2, 5: 8 };
const summary = { totalReviews: 10, averageRating: 4.8, ratingDistribution: distribution };
const fixture = () => ({
  business: {
    _id: "business-id", userId: { _id: "owner-id", level: "one" },
    businessName: "Expert business", displayImage: "https://example.com/expert.png",
    expertType: "Verified", isVerified: false, successfulJobs: 7,
    averageRating: 4.8, totalReviews: 10, ratingDistribution: distribution,
    reviewSummary: summary,
    reviews: [{ _id: "review-id", rating: 5, note: "Complete review text", reviewedAt: "2026-12-01T10:00:00Z", helpfulCount: 3, user: { _id: "reviewer", fullName: "Reviewer Name", profileImage: "https://example.com/reviewer.png" } }],
  }, liked: true, isCompared: true,
});

test("expert info reads nested summaries and keeps the business distinct from its owner", async () => {
  const calls = [];
  const payload = fixture();
  const { fetchBusinessProfile } = load("src/features/businesses/api/fetchBusinessProfile.ts", {
    "@/lib/axiosInstance": { axiosInstance: { get: async (...args) => { calls.push(args); return { data: { data: payload } }; } } },
  });
  const profile = await fetchBusinessProfile("business-id", "viewer-id");
  const mapped = mapBusinessExpertDetails(profile);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "/business/fetch-single-business/business-id");
  assert.equal(profile.isCompared, true);
  assert.equal(mapped.expert.id, "business-id");
  assert.equal(mapped.ownerId, "owner-id");
  assert.equal(mapped.expert.isLiked, true);
  assert.equal(mapped.expert.isVerified, false);
  assert.equal(mapped.expert.noOfCompletedJobs, 7);
  assert.equal(mapped.reviews.totalReviews, 10);
  assert.equal(mapped.reviews.totalComments, 10); // The preview contains only one of ten reviews.
  assert.equal(mapped.reviews.averageRating, 4.8);
  assert.deepEqual(mapped.reviews.ratingDistribution, distribution);
  assert.equal(mapped.reviews.reviews[0].comment, "Complete review text");
  assert.equal(mapped.reviews.reviews[0].createdAt, "2026-12-01T10:00:00Z");
  assert.equal(mapped.reviews.reviews[0].user.displayImage, "https://example.com/reviewer.png");
  assert.equal(mapped.reviews.reviews[0].helpfulCount, 3);
});

test("expert info preserves a genuine zero summary and falls back to root breakdowns", () => {
  const payload = fixture();
  payload.business.reviewSummary = { ...summary, totalReviews: 0, averageRating: 0, ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };
  payload.business.reviews = [];
  const mapped = mapBusinessExpertDetails({ business: payload.business });
  assert.equal(mapped.reviews.averageRating, 0);
  assert.equal(mapped.reviews.totalComments, 0);
  assert.equal(mapped.reviews.totalReviews, 0);
  assert.deepEqual(mapped.reviews.reviews, []);
  delete payload.business.reviewSummary;
  assert.deepEqual(mapBusinessExpertDetails({ business: payload.business }).reviews.ratingDistribution, distribution);
});
