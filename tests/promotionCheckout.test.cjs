/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const jsx = require("react/jsx-runtime");
const { renderToStaticMarkup } = require("react-dom/server");
const load = require("./helpers/loadSource.cjs");
const contexts = load("src/features/payments/helpers/checkoutConfirmation.ts");
const promotionRefresh = load("src/features/promotions/helpers/promotionCache.ts");

const context = { userId: "owner", kind: "promotion", reference: "PS-PROMO-1", transactionId: "transaction-id", returnPath: "/marketplace/materials/material-id?tab=details" };

test("promotion return context is user-scoped and supports safe public listing paths", () => {
  const raw = JSON.stringify(context);
  assert.deepEqual(contexts.parseCheckoutConfirmation(raw, "promotion", "owner"), context);
  assert.equal(contexts.parseCheckoutConfirmation(raw, "promotion", "other"), null);
  assert.equal(contexts.parseCheckoutConfirmation(raw, "job", "owner"), null);
  for (const returnPath of ["https://example.com", "//example.com", "/\\example.com"]) assert.equal(contexts.parseCheckoutConfirmation(JSON.stringify({ ...context, returnPath }), "promotion", "owner"), null);
  assert.equal(contexts.parseCheckoutConfirmation(JSON.stringify({ ...context, kind: "job" }), "job", "owner"), null);
});

const harness = (kind = "promotion", paymentStatus = "successful", returnedReference = "PS-PROMO-1") => {
  const queries = [], verified = [], refreshed = [], navigations = [], buttons = [];
  const saved = { ...context, kind, returnPath: kind === "promotion" ? context.returnPath : "/dashboard/jobs/job-id" };
  const card = load("src/features/payments/components/PaymentConfirmationCard/PaymentConfirmationCard.tsx", {
    "react/jsx-runtime": jsx,
    "lucide-react": { CircleCheck: () => null, CircleX: () => null, Clock3: () => null, LoaderCircle: () => null },
    "@/components/atoms/Button/Button": { default: (props) => { buttons.push(props); return React.createElement("button", null, props.children); } },
    "@/components/atoms/Container/Container": { default: ({ children }) => React.createElement("main", null, children) },
  });
  const component = load("src/features/payments/components/CheckoutConfirmationPage/CheckoutConfirmationPage.tsx", {
    "../PaymentConfirmationCard/PaymentConfirmationCard": card,
    react: { ...React, useSyncExternalStore: (_subscribe, snapshot) => snapshot() }, "react/jsx-runtime": jsx,
    "lucide-react": { CircleCheck: () => null },
    "next/navigation": { useRouter: () => ({ replace: (path) => navigations.push(path) }), useSearchParams: () => new URLSearchParams({ reference: returnedReference }) },
    "@tanstack/react-query": {
      useQueryClient: () => ({ invalidateQueries: async ({ queryKey }) => refreshed.push(queryKey) }),
      useQuery: (config) => {
        queries.push(config);
        return { isSuccess: Boolean(config.enabled), isPending: false, data: config.queryKey.includes("checkout-refresh") ? true : { data: { transaction: { _id: "transaction-id", status: paymentStatus } } } };
      },
    },
    "@/store/authStore": { useStore: (selector) => selector({ currentUser: { _id: "owner" } }) },
    "@/components/atoms/Button/Button": { default: (props) => { buttons.push(props); return React.createElement("button", null, props.children); } },
    "@/components/atoms/Container/Container": { default: ({ children }) => React.createElement("main", null, children) },
    "@/components/ui/skeleton/skeleton": { Skeleton: () => null },
    "@/features/jobs/queries/jobKeys": { jobKeys: { all: ["jobs"] } },
    "@/features/subscriptions/queries/subscriptionKeys": { subscriptionKeys: { all: ["subscriptions"] } },
    "@/features/promotions/helpers/promotionCache": promotionRefresh,
    "../../api/fetchTransactions": { verifyPaystackPayment: async (reference) => verified.push(reference) },
    "../../helpers/normalizeTransactions": load("src/features/payments/helpers/normalizeTransactions.ts"),
    "../../helpers/checkoutConfirmation": { ...contexts, getCheckoutSnapshot: () => JSON.stringify(saved) },
    "../../hooks/useWalletTransactions": { useWalletTransaction: (_id, enabled) => ({ isSuccess: enabled, isPending: false, data: enabled ? { status: paymentStatus } : undefined }) },
    "../../queries/transactionKeys": load("src/features/payments/queries/transactionKeys.ts"),
    "../../queries/walletKeys": load("src/features/payments/queries/walletKeys.ts"),
  }).default;
  const html = renderToStaticMarkup(React.createElement(component, { kind }));
  return { html, queries, verified, refreshed, navigations, buttons };
};

test("promotion callback verifies the saved reference, refreshes promotion data and returns to the listing", async () => {
  const h = harness();
  assert.ok(h.html.includes("Promotion payment successful"));
  await h.queries[0].queryFn();
  assert.deepEqual(h.verified, ["PS-PROMO-1"]);
  await h.queries[1].queryFn();
  for (const key of ["promotions", "reports", "wallets", "wallet-transactions", "materials"]) assert.ok(h.refreshed.some((item) => item[0] === key), key);
  h.buttons.find((button) => button.children === "Back to Listing").onClick();
  assert.deepEqual(h.navigations, [context.returnPath]);
});

test("pending and mismatched promotion returns never display payment success", () => {
  const pending = harness("promotion", "pending");
  assert.ok(pending.html.includes("Payment is awaiting confirmation"));
  assert.ok(!pending.html.includes("Promotion payment successful"));
  const mismatch = harness("promotion", "successful", "DIFFERENT-REFERENCE");
  assert.equal(mismatch.queries[0].enabled, false);
  assert.ok(mismatch.html.includes("Payment reference does not match"));
  assert.ok(!mismatch.html.includes("Promotion payment successful"));
});

test("shared confirmation keeps job and subscription success wording and destinations", () => {
  const jobs = harness("job");
  assert.ok(jobs.html.includes("Job payment successful"));
  assert.ok(jobs.html.includes("Back to Job"));
  const subscriptions = harness("subscription");
  assert.ok(subscriptions.html.includes("Subscription payment successful"));
  assert.ok(subscriptions.html.includes("Back to Subscriptions"));
});
