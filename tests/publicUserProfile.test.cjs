/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const jsx = require("react/jsx-runtime");
const load = require("./helpers/loadSource.cjs");
const mapper = load("src/features/profiles/helpers/mapPublicUser.ts", { "@/lib/helpers/normalizeReview": load("src/lib/helpers/normalizeReview.ts") });
const user = { _id: "user-id", firstName: " Jane ", lastName: "Doe", uniqueId: "public-tag", displayImage: "https://res.cloudinary.com/example/avatar.png", bio: "<p>About me</p>", isVerified: true };

test("public user fields map directly without inventing ratings or counts", () => {
  for (const kind of ["user", "employer", "merchant"]) {
    const profile = mapper.mapPublicUser(user, kind);
    assert.equal(profile.name, "Jane Doe");
    assert.equal(profile.kind, kind);
    assert.equal(profile.image, user.displayImage);
    assert.equal(profile.username, "public-tag");
    assert.equal(profile.verified, true);
    assert.equal(profile.rating, undefined);
    assert.equal(profile.reviewCount, undefined);
  }
});

test("public profile uses the user endpoint once and only uses job/material context for navigation", async () => {
  const requests = [];
  const configs = [];
  const api = load("src/features/profiles/api/fetchPublicUser.ts", {
    "@/lib/axiosInstance": { axiosInstance: { get: async (...args) => { requests.push(args); return { data: { data: user } }; } } },
  });
  const hook = load("src/features/profiles/hooks/usePublicUserProfile.ts", {
    "@tanstack/react-query": { useQuery: (config) => { configs.push(config); return { data: config.select(user), isPending: false, isError: false }; } },
    "../api/fetchPublicUser": api,
    "../helpers/mapPublicUser": mapper,
  });
  const View = () => null;
  const routes = load("src/lib/helpers/routes.ts");
  const Page = load("src/features/profiles/components/PersonProfilePage/PersonProfilePage.tsx", {
    "react/jsx-runtime": jsx,
    "next/navigation": { useSearchParams: () => new URLSearchParams("jobId=job-context&tab=completed&materialId=material-context") },
    "@/components/atoms/BackButton/BackButton": { default: () => null },
    "@/components/molecules/EmptyState/EmptyState": { default: () => null },
    "@/components/atoms/Container/Container": { default: () => null },
    "../../hooks/usePublicUserProfile": hook,
    "@/features/jobs/helpers/manageJobs": { resolveManageJobsTab: (tab) => tab || "listed" },
    "@/lib/helpers/routes": routes,
    "../ProfileSkeleton/ProfileSkeleton": { default: () => null },
    "../PersonProfileView/PersonProfileView": { default: View },
  }).default;
  const page = Page({ id: user._id, kind: "employer", dashboard: true });
  assert.equal(page.type, View);
  assert.equal(configs.length, 1);
  assert.deepEqual(configs[0].queryKey, ["public-user-profile", user._id]);
  const signal = new AbortController().signal;
  await configs[0].queryFn({ signal });
  assert.deepEqual(requests, [["/auth/user-details/user-id", { signal }]]);
  assert.equal(page.props.backHref, "/dashboard/jobs/job-context?tab=completed");
  assert.equal(page.props.reviewsHref, "/dashboard/profiles/employer/user-id/reviews?jobId=job-context&tab=completed");
  assert.equal(page.props.profile.name, "Jane Doe");
});

test("public user API rejects a response for a different user", async () => {
  const { fetchPublicUser } = load("src/features/profiles/api/fetchPublicUser.ts", {
    "@/lib/axiosInstance": { axiosInstance: { get: async () => ({ data: { data: { _id: "different-user" } } }) } },
  });
  await assert.rejects(fetchPublicUser("user-id"), /another user/);
});

const detailedUser = {
  ...user, fullName: "Jane Doe", isVerified: false,
  businessesCount: 1, completedJobs: 2, completedJobsAsArtisan: 2, completedJobsAsOwner: 1,
  averageRating: 4.5, totalReviews: 2,
  ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 },
  reviewSummary: { averageRating: 4.5, totalReviews: 2, averageCommunicationRating: 5, recommendationPercentage: 100, ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 } },
  reviews: [
    { _id: "expert-review", rating: 5, note: "Great work", reviewedAt: "2026-11-26T13:47:05.937Z", reviewType: "expert", helpfulCount: 0, notHelpfulCount: 0, user: { _id: "reviewer-one", fullName: "Reviewer One", userName: null, profileImage: "https://example.com/reviewer.png" } },
    { _id: "owner-review", rating: 4, comment: "Good client", createdAt: "2026-11-18T17:46:23.180Z", reviewType: "job_owner", helpfulCount: 2, notHelpfulCount: 1, user: { _id: "reviewer-two", fullName: "Reviewer Two" } },
  ],
};

test("public user response populates actual ratings, breakdowns, counts and mixed review previews for every profile kind", () => {
  for (const kind of ["user", "employer", "merchant"]) {
    const mapped = mapper.mapPublicUser(detailedUser, kind);
    assert.equal(mapped.rating, 4.5);
    assert.equal(mapped.reviewCount, 2);
    assert.deepEqual(mapped.distribution, detailedUser.ratingDistribution);
    assert.equal(mapped.reviews.length, 2);
    assert.equal(mapped.reviews[0].reviewType, "expert");
    assert.equal(mapped.reviews[1].reviewType, "job_owner");
    assert.equal(mapped.reviews[0].comment, "Great work");
    assert.equal(mapped.reviews[0].createdAt, "2026-11-26T13:47:05.937Z");
    assert.equal(mapped.reviews[0].user.displayImage, "https://example.com/reviewer.png");
    assert.equal(mapped.reviews[1].helpfulCount, 2);
    assert.equal(mapped.reviews[1].notHelpfulCount, 1);
    assert.equal(mapped.verified, false);
    assert.equal(mapped.online, undefined); // Active account status is not an online indicator.
  }
  const employer = mapper.mapPublicUser(detailedUser, "employer");
  assert.equal(employer.activityCount, 1);
  assert.equal(employer.activityLabel, "Jobs completed");
  assert.equal(mapper.mapPublicUser(detailedUser, "user").activityCount, 2);
  const merchant = mapper.mapPublicUser(detailedUser, "merchant");
  assert.equal(merchant.activityCount, 1);
  assert.equal(merchant.activityLabel, "Businesses"); // businessesCount is not products listed.
});

test("zero review summaries take precedence over root fallbacks and missing profile images retain the default avatar", () => {
  const zero = { averageRating: 0, totalReviews: 0, ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };
  const mapped = mapper.mapPublicUser({ ...detailedUser, reviewSummary: zero, reviews: [], completedJobsAsOwner: 0, displayImage: null }, "employer");
  assert.equal(mapped.rating, 0);
  assert.equal(mapped.reviewCount, 0);
  assert.equal(mapped.activityCount, 0);
  assert.deepEqual(mapped.distribution, zero.ratingDistribution);
  assert.deepEqual(mapped.reviews, []);
  assert.equal(mapped.image, undefined);
  assert.equal(mapper.mapPublicUser({ ...user, displayImage: "", profileImage: "https://example.com/avatar.png" }, "user").image, "https://example.com/avatar.png");
});

test("existing profile sections receive server totals rather than the length of a limited preview", () => {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const ratings = [], breakdowns = [], comments = [];
  const View = load("src/features/profiles/components/PersonProfileView/PersonProfileView.tsx", {
    react: React, "react/jsx-runtime": jsx,
    "@/features/reports/hooks/useResourceTracking": { useResourceTracking: () => ({ ref: null }) },
    "@/features/reports/hooks/useProfileShare": { useProfileShare: () => () => {} },
    "next/link": { default: ({ children }) => children },
    "lucide-react": { Heart: () => null, Share2: () => null, Flag: () => null },
    sonner: { toast: { info() {} } },
    "@/components/atoms/BackButton/BackButton": { default: () => null },
    "@/components/atoms/Container/Container": { default: ({ children }) => children },
    "@/components/atoms/ProfileAvatar/ProfileAvatar": { default: () => null },
    "@/components/atoms/ItemName/ItemName": { default: ({ title }) => title },
    "@/components/atoms/IdentifierBadge/IdentifierBadge": { default: () => null },
    "@/components/molecules/RatingSummary/RatingSummary": { default: (props) => { ratings.push(props); return null; } },
    "@/components/molecules/ReviewBreakdown/ReviewBreakdown": { default: (props) => { breakdowns.push(props); return null; } },
    "@/components/molecules/CommentWrapper/CommentWrapper": { default: (props) => { comments.push(props); return null; } },
    "@/components/atoms/RichTextContent/RichTextContent": { default: () => null },
  }).default;
  const profile = mapper.mapPublicUser({ ...detailedUser, reviewSummary: { ...detailedUser.reviewSummary, totalReviews: 12 } }, "employer");
  renderToStaticMarkup(React.createElement(View, { profile, profileHref: "/profile", reviewsHref: "/reviews", shareHref: "/profile", dashboard: true }));
  assert.equal(ratings[0].rating, 4.5);
  assert.equal(breakdowns[0].totalReviews, 12);
  assert.deepEqual(breakdowns[0].reviewBreakdown, detailedUser.ratingDistribution);
  assert.equal(comments[0].totalComments, 12);
  assert.equal(comments[0].reviews.length, 2);
  assert.equal(comments[0].link, "/reviews");
  assert.equal(comments[0].canRateHelpfulness, false);
});
