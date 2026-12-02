/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const jsx = require("react/jsx-runtime");
const { renderToStaticMarkup } = require("react-dom/server");
const load = require("./helpers/loadSource.cjs");

const data = {
  product: { _id: "material-id", userId: { _id: "merchant-id" }, merchantName: "Merchant" },
  averageRating: 4.5, numberOfRatings: 20,
  ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 10, 5: 10 },
  reviewsData: Array.from({ length: 4 }, (_, index) => ({ _id: `review-${index}`, rating: 5, note: `Review ${index}`, user: { fullName: "Reviewer" } })),
};

test("material review preview uses the product response without making a review query", () => {
  const comments = [];
  const breakdowns = [];
  const ratings = [];
  const Summary = load("src/features/materials/components/MaterialReviewSummary/MaterialReviewSummary.tsx", {
    react: React, "react/jsx-runtime": jsx,
    "@/lib/helpers/normalizeReview": load("src/lib/helpers/normalizeReview.ts"),
    "@/components/molecules/CommentWrapper/CommentWrapper": { default: (props) => { comments.push(props); return null; } },
    "@/components/molecules/ReviewBreakdown/ReviewBreakdown": { default: (props) => { breakdowns.push(props); return null; } },
    "@/components/molecules/RatingSummary/RatingSummary": { default: (props) => { ratings.push(props); return null; } },
  }).default;
  renderToStaticMarkup(React.createElement(Summary, { data, reviewLink: "/materials/material-id/reviews" }));
  assert.equal(comments.at(-1).totalComments, 20);
  assert.equal(comments.at(-1).reviews.length, 3);
  assert.equal(comments.at(-1).reviews[0].comment, "Review 0");
  assert.equal(comments.at(-1).link, "/materials/material-id/reviews");
  assert.equal(breakdowns.at(-1).totalReviews, 20);
  assert.deepEqual(breakdowns.at(-1).reviewBreakdown, data.ratingDistribution);
  assert.equal(ratings.at(-1).rating, 4.5);
  renderToStaticMarkup(React.createElement(Summary, { data: { ...data, reviewsData: [], averageRating: 0, numberOfRatings: 0 }, reviewLink: "/reviews" }));
  assert.deepEqual(comments.at(-1).reviews, []);
  assert.equal(comments.at(-1).totalComments, 0);
  assert.equal(ratings.at(-1).rating, 0);
});

for (const publicPage of [false, true]) {
  test(`${publicPage ? "public" : "dashboard"} material info passes its existing response to the review preview`, () => {
    let queries = 0;
    let preview;
    const Wrapper = load(`src/features/materials/components/${publicPage ? "PublicMaterialInfoWrapper/PublicMaterialInfoWrapper" : "MaterialInfoWrapper/MaterialInfoWrapper"}.tsx`, {
      "react/jsx-runtime": jsx,
      "@/components/atoms/Container/Container": { default: ({ children }) => children },
      "../MaterialMainInfo/MaterialMainInfo": { default: () => null },
      "../MaterialReviewSummary/MaterialReviewSummary": { default: (props) => { preview = props; return null; } },
      ...(publicPage ? {
        "../MaterialInfoWrapper/MaterialInfoSkeleton/MaterialInfoSkeleton": { default: () => null },
        "../PublicSellersOtherMaterials/PublicSellersOtherMaterials": { default: () => null },
      } : {
        "./MaterialInfoSkeleton/MaterialInfoSkeleton": { default: () => null },
        "../OtherSellersMaterials/OtherSellersMaterials": { default: () => null },
      }),
      "@/components/molecules/EmptyState/EmptyState": { default: () => null },
      "@/lib/helpers/routes": load("src/lib/helpers/routes.ts"),
      "../../hooks/useGetMaterialInfo": { useGetMaterialInfo: (id) => { queries++; assert.equal(id, "material-id"); return { data, isLoading: false }; } },
    }).default;
    renderToStaticMarkup(React.createElement(Wrapper, { materialId: "material-id" }));
    assert.equal(queries, 1);
    assert.equal(preview.data, data);
    assert.ok(preview.reviewLink.endsWith("/materials/material-id/reviews"));
  });
}
