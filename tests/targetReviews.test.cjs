/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const React = require("react");
const jsx = require("react/jsx-runtime");
const { renderToStaticMarkup } = require("react-dom/server");
const load = require("./helpers/loadSource.cjs");
const normalize = load("src/lib/helpers/normalizeReview.ts");

const response = (type, id = "target-id") => ({
  target: { type, id, name: "Review Target", image: "https://example.com/target.png" },
  averageRating: 4.5, averageCommunicationRating: type === "material" ? null : 4, recommendationPercentage: type === "material" ? null : 80,
  totalReviews: 21, ratingDistribution: { 1: 0, 2: 0, 3: 1, 4: 10, 5: 10 }, ratingBreakdown: [],
  reviews: [{ _id: "review-id", rating: 5, note: "A complete review comment", reviewedAt: "2026-12-01T10:00:00Z", helpfulCount: 6, notHelpfulCount: 1, user: { _id: "reviewer", fullName: "Jane Reviewer", profileImage: "https://example.com/reviewer.png" } }],
  pagination: { page: 2, limit: 10, total: 21, pages: 3, hasNextPage: true, hasPreviousPage: true },
});

test("all review types use one endpoint with real server pagination and sorting", async () => {
  for (const type of ["user", "expert", "material"]) {
    const calls = [];
    const { fetchTargetReviews } = load("src/features/reviews/api/fetchTargetReviews.ts", { "@/lib/helpers/normalizeReview": normalize,
      "@/lib/axiosInstance": { axiosInstance: { get: async (...args) => { calls.push(args); return { data: { data: response(type, "target/id") } }; } } },
    });
    const signal = new AbortController().signal;
    const data = await fetchTargetReviews({ type, targetId: "target/id", page: 2, limit: 10, sortBy: "mostRelevant" }, signal);
    assert.deepEqual(calls, [[`/reviews/${type}/target%2Fid`, { params: { page: 2, limit: 10, sortBy: "mostRelevant" }, signal }]]);
    assert.equal(data.reviews[0].comment, "A complete review comment");
    assert.equal(data.reviews[0].user.fullName, "Jane Reviewer");
    assert.equal(data.reviews[0].user.displayImage, "https://example.com/reviewer.png");
    assert.equal(data.reviews[0].helpfulCount, 6);
    assert.equal(data.reviews[0].createdAt, "2026-12-01T10:00:00Z");
    assert.equal(data.pagination.pages, 3);
    assert.equal(data.averageCommunicationRating, type === "material" ? null : 4);
  }
});

test("review reader rejects a response belonging to a different target", async () => {
  const { fetchTargetReviews } = load("src/features/reviews/api/fetchTargetReviews.ts", { "@/lib/helpers/normalizeReview": normalize, "@/lib/axiosInstance": { axiosInstance: { get: async () => ({ data: { data: response("user", "other") } }) } } });
  await assert.rejects(fetchTargetReviews({ type: "user", targetId: "selected" }), /reviews response/);
});

test("sorting resets to page one and query keys distinguish target type and page", () => {
  const state = [];
  let cursor = 0;
  let config;
  const { useTargetReviews } = load("src/features/reviews/hooks/useTargetReviews.ts", {
    axios: { isAxiosError: () => false },
    "@/store/authStore": { useStore: (selector) => selector({ currentUser: { _id: "viewer" }, isAuthInitialized: true }) },
    react: { useState: (initial) => { const index = cursor++; if (!(index in state)) state[index] = initial; return [state[index], (value) => { state[index] = value; }]; } },
    "@tanstack/react-query": { keepPreviousData: (data) => data, useQuery: (options) => { config = options; return {}; } },
    "../api/fetchTargetReviews": { fetchTargetReviews() {} },
  });
  const render = (type = "expert") => { cursor = 0; return useTargetReviews(type, "business-id"); };
  render().setPage(3);
  render();
  assert.deepEqual(config.queryKey, ["target-reviews", "expert", "business-id", 3, "newest", "viewer"]);
  render().setSortBy("mostRelevant");
  render();
  assert.deepEqual(config.queryKey, ["target-reviews", "expert", "business-id", 1, "mostRelevant", "viewer"]);
  render("user");
  assert.equal(config.queryKey[1], "user");
});

test("job reviews use the owner ID from the URL without loading job information", async () => {
  const routes = load("src/lib/helpers/routes.ts").routes;
  const href = routes.dashboardLinks.marketplaceJobReviews("job/id", "owner/id");
  assert.equal(href, "/dashboard/marketplace/jobs/job%2Fid/reviews?ownerId=owner%2Fid");
  const targetPage = () => null;
  const Page = load("src/features/reviews/components/JobOwnerReviewsPage.tsx", {
    "react/jsx-runtime": jsx,
    "@/components/atoms/BackButton/BackButton": { default: () => null },
    "@/components/atoms/Container/Container": { default: () => null },
    "@/components/molecules/EmptyState/EmptyState": { default: () => null },
    "@/lib/helpers/routes": { routes },
    "./TargetReviewsPage": { default: targetPage },
  }).default;
  const element = Page({ jobId: "job-id", ownerId: "job-owner-user" });
  assert.equal(element.type, targetPage);
  assert.equal(element.props.type, "user");
  assert.equal(element.props.targetId, "job-owner-user");
  assert.equal(element.props.backHref, routes.dashboardLinks.marketplaceJobInfo("job-id"));
  assert.equal(element.props.profileHref, routes.dashboardLinks.employerProfile("job-owner-user", "job-id"));
  assert.notEqual(Page({ jobId: "job-id" }).type, targetPage);
  const Route = load("src/app/dashboard/marketplace/jobs/[id]/reviews/page.tsx", {
    "react/jsx-runtime": jsx,
    "@/lib/seo/metadata": { createPageMetadata: () => ({}) },
    "@/components/templates/DashboardLayout/DashboardLayout": { default: () => null },
    "@/features/reviews/components/JobOwnerReviewsPage": { default: Page },
  }).default;
  const route = await Route({ params: Promise.resolve({ id: "job-id" }), searchParams: Promise.resolve({ ownerId: "job-owner-user" }) });
  assert.deepEqual(route.props.children.props, { jobId: "job-id", ownerId: "job-owner-user" });
});

test("marketplace job cards include the poster user ID in review links", () => {
  const cards = [];
  const routes = load("src/lib/helpers/routes.ts").routes;
  const List = load("src/features/jobs/components/JobCardList/JobCardList.tsx", {
    "react/jsx-runtime": jsx,
    "framer-motion": { motion: { div: ({ children }) => React.createElement("div", null, children) } },
    "@/components/atoms/Button/Button": { default: () => null },
    "@/components/molecules/EmptyState/EmptyState": { default: () => null },
    "@/lib/hooks/useInfiniteScrollTrigger": { useInfiniteScrollTrigger: () => null },
    "@/lib/utils": { cn: (...classes) => classes.filter(Boolean).join(" ") },
    "../JobCard/JobCardSkeleton/JobCardSkeleton": { default: () => null },
    "../JobCardItem/JobCardItem": { default: (props) => { cards.push(props); return null; } },
  }).default;
  renderToStaticMarkup(React.createElement(List, {
    jobs: [{ id: "job-id", posterId: "owner-id" }],
    getDetailsHref: routes.dashboardLinks.marketplaceJobInfo,
    getReviewsHref: routes.dashboardLinks.marketplaceJobReviews,
    isLoading: false, isError: false, hasNextPage: false, isFetchingNextPage: false,
    fetchNextPage() {}, refetch() {},
  }));
  assert.equal(cards[0].reviewsHref, "/dashboard/marketplace/jobs/job-id/reviews?ownerId=owner-id");
});

test("review pages retain existing profile panels and pagination while using API data", () => {
  let current;
  let pathname = "/marketplace/materials/target-id/reviews";
  const comments = [];
  const container = ({ children, className }) => React.createElement("div", { className }, children);
  const component = load("src/features/reviews/components/TargetReviewsPage.tsx", {
    react: React, "react/jsx-runtime": jsx,
    "next/navigation": { usePathname: () => pathname, useSearchParams: () => new URLSearchParams() },
    "next/link": { default: ({ children, href, className }) => React.createElement("a", { href, className }, children) },
    "framer-motion": { motion: { div: container } },
    "lucide-react": { Flag: () => null },
    sonner: { toast: { info() {} } },
    "@/components/atoms/ProfileAvatar/ProfileAvatar": { default: () => null },
    "@/components/atoms/ItemName/ItemName": { default: ({ title }) => title },
    "@/components/atoms/BackButton/BackButton": { default: () => null },
    "@/components/atoms/Container/Container": { default: container },
    "@/components/atoms/FilterSectionWrapper/FilterSectionWrapper": { default: container },
    "@/components/atoms/FilterTilte/FilterTilte": { default: ({ title }) => title },
    "@/components/atoms/FlagActionBtn/FlagActionBtn": { default: ({ actionTitle }) => actionTitle },
    "@/features/businesses/components/BusinessFlagButton/BusinessFlagButton": { default: () => "Flag expert" },
    "@/features/experts/hooks/useExpertReviewsPage": { useExpertReviewsPage: () => ({}) },
    "@/components/molecules/RatingSummary/RatingSummary": { default: ({ title, rating }) => React.createElement("span", null, title, ": ", rating) },
    "@/components/molecules/UserRatingCard/UserRatingCard": { default: ({ fullName }) => fullName },
    "@/components/molecules/EmptyState/EmptyState": { default: () => null },
    "@/components/molecules/CommentWrapper/CommentWrapper": { default: (props) => { comments.push(props); return React.createElement("p", null, props.totalComments, " comments"); } },
    "@/components/molecules/ReviewBreakdown/ReviewBreakdown": { default: () => null },
    "@/features/profiles/components/ProfileSkeleton/ProfileSkeleton": { default: () => null },
    "@/features/materials/components/MaterialReviewModal/MaterialReviewModal": { default: () => null, ReviewModal: () => null },
    "@/store/authStore": { useStore: (selector) => selector({ currentUser: { _id: "viewer" }, isAuthInitialized: true }) },
    "../hooks/useTargetReviews": { useTargetReviews: () => ({ data: current, isPending: false, isError: false, isFetching: false, isPlaceholderData: false, setPage() {} }) },
  }).default;
  current = response("material");
  current.target.merchantName = "Merchant Name";
  const html = renderToStaticMarkup(React.createElement(component, { type: "material", targetId: "target-id" }));
  assert.ok(html.includes("Merchant profile"));
  assert.ok(html.includes("Merchant Name"));
  assert.ok(html.includes("Merchant Rating"));
  assert.ok(html.includes("pt-6 pb-15"));
  assert.ok(html.includes("space-y-6 max-w-96.75"));
  assert.ok(!html.includes("Communication"));
  assert.ok(!html.includes("Average rating"));
  assert.equal(comments.at(-1).totalComments, 21);
  assert.equal(comments.at(-1).pagination.page, 2);
  assert.equal(comments.at(-1).pagination.hasMore, true);
  current = response("expert");
  pathname = "/dashboard/jobs/job-id/applicants/target-id/reviews";
  const expertHtml = renderToStaticMarkup(React.createElement(component, { type: "expert", targetId: "target-id", dashboard: true }));
  assert.ok(expertHtml.includes("Expert profile"));
  assert.ok(expertHtml.includes("Review Target"));
  assert.ok(expertHtml.includes("Expert Rating"));
  assert.ok(expertHtml.includes("space-y-6 pb-20 pt-4"));
  assert.ok(expertHtml.includes("xl:grid-cols-[minmax(0,1fr)_32%]"));
  assert.equal(comments.at(-1).canRateHelpfulness, false);
  assert.equal(comments.at(-1).canAddComment, true);
  current = response("user");
  pathname = "/dashboard/profiles/employer/target-id/reviews";
  const userHtml = renderToStaticMarkup(React.createElement(component, { type: "user", targetId: "target-id", dashboard: true }));
  assert.ok(userHtml.includes("Employer profile"));
  assert.ok(userHtml.includes("Employer rating"));
  assert.ok(userHtml.includes("lg:grid-cols-[minmax(0,1fr)_minmax(260px,32%)]"));
  assert.ok(userHtml.includes("py-4 sm:py-6"));
  pathname = "/dashboard/marketplace/jobs/job-id/reviews";
  const jobHtml = renderToStaticMarkup(React.createElement(component, { type: "user", targetId: "target-id", dashboard: true }));
  assert.ok(jobHtml.includes("Employer profile"));
  assert.ok(jobHtml.includes("Employer Rating"));
  assert.ok(jobHtml.includes("space-y-6 pb-20 pt-4"));
  assert.ok(jobHtml.includes("flex flex-wrap items-start justify-between gap-4"));
  assert.ok(jobHtml.includes("Flag employer"));
});

test("every dedicated reviews route uses the shared API reader rather than legacy profile requests", () => {
  const pages = [];
  function scan(directory) {
    for (const item of fs.readdirSync(directory, { withFileTypes: true })) {
      const filename = path.join(directory, item.name);
      if (item.isDirectory()) scan(filename);
      else if (item.name === "page.tsx" && path.basename(path.dirname(filename)) === "reviews") pages.push(filename);
    }
  }
  scan(path.resolve(__dirname, "../src/app"));
  assert.equal(pages.length, 9);
  for (const filename of pages) {
    const source = fs.readFileSync(filename, "utf8");
    assert.match(source, /TargetReviewsPage|JobOwnerReviewsPage/, filename);
    assert.doesNotMatch(source, /<(?:DashboardExpertReviews|PersonProfilePage|MaterialReviewInfoWrapper|ApplicantProfilePage)\b/, filename);
  }
});
