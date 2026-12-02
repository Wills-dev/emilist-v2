/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const jsx = require("react/jsx-runtime");
const { renderToStaticMarkup } = require("react-dom/server");
const load = require("./helpers/loadSource.cjs");
const patch = load("src/features/materials/helpers/updateReviewHelpfulness.ts");
const vote = { helpfulCount: 5, notHelpfulCount: 1, isHelpful: true, isNotHelpful: false };

test("material voting sends the review ID and true/false as query parameters with no body", async () => {
  const calls = [];
  const api = load("src/features/materials/api/index.ts", {
    "@/lib/axiosInstance": { axiosInstance: { post: async (...args) => { calls.push(args); return { data: { message: "success", data: vote } }; } } },
  });
  for (const isHelpful of [true, false]) {
    assert.deepEqual(await api.rateReviewHelpfulness({ reviewId: "review/id", isHelpful }), vote);
    assert.deepEqual(calls.at(-1), ["/material/review/review%2Fid/helpful", undefined, { params: { isHelpful } }]);
  }
});

test("cache updates affect the matching review in previews and lists without changing other reviews", () => {
  const other = { _id: "other-review", helpfulCount: 9 };
  const data = { reviews: [{ _id: "review-id", helpfulCount: 4 }, other], product: { reviews: [{ _id: "review-id" }] }, reviewsData: [{ _id: "review-id" }] };
  const updated = patch.updateReviewHelpfulness(data, "review-id", vote);
  assert.equal(updated.reviews[0].helpfulCount, 5);
  assert.equal(updated.reviews[0].isHelpful, true);
  assert.equal(updated.reviews[1], other);
  assert.equal(updated.product.reviews[0].isNotHelpful, false);
  assert.equal(updated.reviewsData[0].notHelpfulCount, 1);
  const removed = patch.updateReviewHelpfulness(updated, "review-id", { ...vote, helpfulCount: 0, isHelpful: false });
  assert.equal(removed.reviews[0].helpfulCount, 0);
  assert.equal(removed.reviews[0].isHelpful, false);
});

test("vote requests lock double clicks, apply returned state, and scope caches to the voting user", () => {
  let config, mutationData, variables, userId = "viewer";
  const pending = { current: false }, requests = [], messages = [], updates = [], login = [];
  const hook = load("src/features/materials/hooks/useRateReviewHelpfulness.ts", {
    react: { useRef: () => pending },
    "@tanstack/react-query": {
      useQueryClient: () => ({ setQueriesData: (filter, update) => updates.push([filter.predicate({ queryKey: [...filter.queryKey, "viewer"] }), filter.predicate({ queryKey: [...filter.queryKey, "other-user"] }), update({ reviews: [{ _id: "review-id" }] })]) }),
      useMutation: (options) => { config = options; return { data: mutationData, variables, isPending: false, mutate: (args) => { variables = args; requests.push(args); } }; },
    },
    axios: { isAxiosError: () => false },
    sonner: { toast: { success: (message) => messages.push(message), error() {} } },
    "../api": { rateReviewHelpfulness() {} }, "../helpers/updateReviewHelpfulness": patch,
    "@/lib/helpers/promiseError": { promiseErrorFunction() {} },
    "@/store/authStore": { useStore: (selector) => selector({ currentUser: userId ? { _id: userId } : null, openModal: (name) => login.push(name), setIsModalFlow() {} }) },
  }).useRateReviewHelpfulness;
  let form = hook("review-id");
  form.rateHelpfulness(true); form.rateHelpfulness(true);
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0], { reviewId: "review-id", userId: "viewer", isHelpful: true });
  config.onSuccess(vote, variables); config.onSettled(); mutationData = vote;
  assert.deepEqual(hook("review-id").vote, vote);
  assert.equal(updates.length, 3);
  assert.ok(updates.every(([same, other, data]) => same && !other && data.reviews[0].helpfulCount === 5));
  const removed = { ...vote, helpfulCount: 4, isHelpful: false };
  hook("review-id").rateHelpfulness(true);
  config.onSuccess(removed, variables); config.onSettled(); mutationData = removed;
  assert.equal(hook("review-id").vote.isHelpful, false);
  assert.equal(messages.at(-1), "Vote removed.");
  assert.equal(config.retry, false);
  userId = "other-user";
  assert.equal(hook("review-id").vote, undefined);
  userId = undefined;
  hook("review-id").rateHelpfulness(false);
  assert.deepEqual(login, ["login"]);
  assert.equal(requests.length, 2);
});

test("buttons display returned zero counts and exclusive selected states, including vote removal", () => {
  let response = vote;
  const Component = load("src/components/atoms/ReviewCommentActions/ReviewCommentActions.tsx", {
    "react/jsx-runtime": jsx,
    "../icons/HandIcon/HandIcon": { default: () => null },
    "@/features/materials/hooks/useRateReviewHelpfulness": { useRateReviewHelpfulness: () => ({ vote: response, isPending: false }) },
  }).default;
  let html = renderToStaticMarkup(React.createElement(Component, { id: "review-id", variant: "small" }));
  assert.ok(html.includes("Helpful (5)"));
  assert.ok(html.includes("Not Helpful (1)"));
  assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 1);
  response = { helpfulCount: 0, notHelpfulCount: 0, isHelpful: false, isNotHelpful: false };
  html = renderToStaticMarkup(React.createElement(Component, { id: "review-id", variant: "small" }));
  assert.ok(html.includes("Helpful (0)"));
  assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 0);
  html = renderToStaticMarkup(React.createElement(Component, { id: "review-id", variant: "small", helpfulCount: 8, notHelpfulCount: 2, isHelpful: false, isNotHelpful: true }));
  assert.ok(html.includes("Helpful (8)"));
  assert.ok(html.includes("Not Helpful (2)"));
  assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 1);
});
