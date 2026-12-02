/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const jsx = require("react/jsx-runtime");
const { renderToStaticMarkup } = require("react-dom/server");
const load = require("./helpers/loadSource.cjs");
const helpers = load("src/features/promotions/helpers/promotion.ts");
const normalize = load("src/features/promotions/helpers/normalizePromotion.ts");

test("promotions use canonical types, supported durations and server-calculated prices", () => {
  assert.deepEqual(helpers.promotionPlans, [{ duration: 7 }, { duration: 14 }, { duration: 30 }]);
  for (const duration of [0, 1, 8, 21, 45, 60, 90, 120, 365, NaN]) assert.throws(() => helpers.validatePromotion("id", "job", duration));
  assert.throws(() => helpers.validatePromotion("", "job", 7));
  assert.throws(() => helpers.validatePromotion("id", "business", 7));
  for (const type of ["job", "expert", "material"]) helpers.validatePromotion("id", type, 7);
  assert.equal(normalize.normalizePromotion({ data: { _id: "promo", cost: 4100 } }, 14).cost, 4100);
  assert.equal(normalize.normalizePromotion({ data: { promotion: { _id: "promo", cost: "4900" } } }, 14).cost, 4900);
  assert.equal(normalize.normalizePromotion({ data: { _id: "promo" } }, 14).cost, undefined);
  assert.throws(() => normalize.normalizePromotion({ data: {} }, 14), /promotion ID/);
});

test("creation posts the resource ID, type and duration, then retains the returned promotion ID", async () => {
  const calls = [];
  const api = load("src/features/promotions/api/createPromotion.ts", {
    "../helpers/promotion": helpers, "../helpers/normalizePromotion": normalize,
    "@/lib/axiosInstance": { axiosInstance: { post: async (...args) => { calls.push(args); return { data: { message: "success", data: { promotion: { _id: "promotion-id", cost: 4200, currency: "NGN", paymentStatus: "pending", isActive: false } } } }; } } },
  });
  for (const type of ["job", "expert", "material"]) {
    const created = await api.createPromotion({ id: "resource/id", type, duration: 14 });
    assert.deepEqual(calls.pop(), ["/subscription/promote/resource%2Fid", { type, duration: 14 }]);
    assert.equal(created.id, "promotion-id");
    assert.equal(created.cost, 4200);
    assert.equal(created.isActive, false);
  }
  await assert.rejects(api.createPromotion({ id: "id", type: "job", duration: 21 }));
  assert.equal(calls.length, 0);
});

test("promotion payment uses the promotion ID and the documented Wallet/Card payloads", async () => {
  const calls = [];
  const { payPromotion } = load("src/features/promotions/api/payPromotion.ts", {
    "@/lib/axiosInstance": { axiosInstance: { post: async (...args) => { calls.push(args); return { data: { message: "success" } }; } } },
  });
  await payPromotion({ promotionId: "promo/id", paymentMethod: "Wallet", currency: "NGN", redirectUrl: "https://example.com/ignored" });
  await payPromotion({ promotionId: "promo/id", paymentMethod: "Card", currency: "NGN", redirectUrl: "https://example.com/dashboard/promotions/payment-complete" });
  assert.deepEqual(calls, [
    ["/subscription/promotions/promo%2Fid/pay", { paymentMethod: "Wallet", currency: "NGN" }],
    ["/subscription/promotions/promo%2Fid/pay", { paymentMethod: "Card", currency: "NGN", redirectUrl: "https://example.com/dashboard/promotions/payment-complete" }],
  ]);
  await assert.rejects(payPromotion({ promotionId: "", paymentMethod: "Wallet", currency: "NGN" }));
  await assert.rejects(payPromotion({ promotionId: "promo", paymentMethod: "Card", currency: "NGN" }));
  assert.equal(normalize.isPromotionActive({ data: { promotion: { paymentStatus: "pending", isActive: false } } }), false);
  assert.equal(normalize.isPromotionActive({ data: { promotion: { paymentStatus: "paid", isActive: true } } }), true);
});

test("promotion actions are hidden from visitors and nonowners for every resource type", () => {
  for (const type of ["job", "expert", "material"]) {
    for (const [userId, ownerId, visible] of [[undefined,"owner",false],["other","owner",false],["owner",undefined,false],["owner","owner",true]]) {
      const action = load("src/features/promotions/components/PromotionAction/PromotionAction.tsx", {
        react: React, "react/jsx-runtime": jsx,
        "@/store/authStore": { useStore: (selector) => selector({ currentUser: userId ? { _id: userId } : null }) },
        "@/components/atoms/PromoteBtn/PromoteBtn": { default: () => React.createElement("button", null, "Promote") },
        "../../helpers/promotion": helpers,
        "../PromoteListingModal/PromoteListingModal": { default: () => null },
      }).default;
      assert.equal(renderToStaticMarkup(React.createElement(action, { id: "resource", type, ownerId })).includes("Promote"), visible);
    }
  }
});

test("shared promotion modal preserves contextual design and shows three plans before server-priced payment", () => {
  let state = { isOwner: true, duration: 7 };
  const modal = load("src/features/promotions/components/PromoteListingModal/PromoteListingModal.tsx", {
    "react/jsx-runtime": jsx,
    "@/components/atoms/Button/Button": { default: ({ children, type, disabled }) => React.createElement("button", { type, disabled }, children) },
    "@/components/atoms/ModalWrapper/ModalWrapper": { default: ({ children, title }) => React.createElement("section", null, React.createElement("h1", null, title), children) },
    "@/features/payments/components/PaymentMethodFields/PaymentMethodFields": { default: () => React.createElement("p", null, "Wallet or Paystack") },
    "@/features/jobs/helpers/manageJobs": { formatBudgetAmount: (amount) => `NGN ${amount}` },
    "../../helpers/promotion": helpers,
    "../../hooks/usePromotionForm": { usePromotionForm: () => state },
  }).default;
  for (const type of ["job", "expert", "material"]) {
    const html = renderToStaticMarkup(React.createElement(modal, { id: "resource", type, ownerId: "owner", onClose() {} }));
    assert.ok(html.includes(helpers.promotionCopy[type].title));
    assert.equal((html.match(/type="radio"/g) ?? []).length, 3);
    assert.match(html, /checked="" value="7"/);
    assert.ok(!html.includes("1,750"));
    assert.ok(html.includes("Continue"));
  }
  state = { ...state, promotion: { id: "promo", duration: 14, cost: 4200 }, currency: "NGN", canPay: true, paymentMethod: "Wallet" };
  const paidStep = renderToStaticMarkup(React.createElement(modal, { type: "material" }));
  assert.ok(paidStep.includes("NGN 4200"));
  assert.ok(paidStep.includes("Wallet or Paystack"));
  assert.ok(paidStep.includes("Pay and Promote"));
  assert.equal((paidStep.match(/type="radio"/g) ?? []).length, 0);
});
