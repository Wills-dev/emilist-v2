/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const load = require("./helpers/loadSource.cjs");
const helpers = load("src/features/promotions/helpers/promotion.ts");
const normalize = load("src/features/promotions/helpers/normalizePromotion.ts");
const checkout = load("src/lib/helpers/paymentRedirect.ts");
const promotion = { id: "promotion-id", duration: 14, cost: 4200, currency: "NGN", paymentStatus: "pending", isActive: false };

const harness = ({ initialPromotion, userId = "owner", create, pay } = {}) => {
  const slots = [], refs = [], creations = [], payments = [], walletCalls = [], closes = [];
  let slot = 0, ref = 0;
  const wallets = { data: [{ currency: "NGN", balance: 5000 }], isPending: false, isError: false };
  const hook = load("src/features/promotions/hooks/usePromotionForm.ts", {
    react: {
      useState: (initial) => { const index = slot++; if (!(index in slots)) slots[index] = initial; return [slots[index], (value) => { slots[index] = typeof value === "function" ? value(slots[index]) : value; }]; },
      useRef: (initial) => { const index = ref++; return refs[index] ??= { current: initial }; },
    },
    "@/store/authStore": { useStore: (selector) => selector({ currentUser: userId ? { _id: userId } : null }) },
    "@/features/payments/hooks/useFetchWallets": { useFetchWallets: (enabled) => { walletCalls.push(enabled); return wallets; } },
    "@/lib/helpers/paymentRedirect": { getPaymentReturnUrl: (path) => `https://example.com${path}` },
    "../helpers/promotion": helpers,
    "./useCreatePromotion": { useCreatePromotion: () => ({ isPending: false, mutateAsync: async (args) => { creations.push(args); return create ? create(args) : promotion; } }) },
    "./usePayPromotion": { usePayPromotion: () => ({ isPending: false, mutateAsync: async (args) => { payments.push(args); if (pay) return pay(args); } }) },
  }).usePromotionForm;
  return {
    creations, payments, wallets, walletCalls, closes,
    render: () => { slot = 0; ref = 0; return hook({ id: "material-id", type: "material", ownerId: "owner", initialPromotion, onClose: () => closes.push(true) }); },
  };
};
const event = { preventDefault() {} };

test("promotion creation precedes payment, loads wallets only at payment, and retries the same promotion", async () => {
  const h = harness({ pay: () => { throw new Error("Network error"); } });
  let form = h.render();
  assert.equal(h.walletCalls.at(-1), false);
  await form.submit(event);
  assert.deepEqual(h.creations, [{ id: "material-id", type: "material", duration: 7 }]);
  assert.equal(h.payments.length, 0);
  form = h.render();
  assert.equal(form.promotion.id, "promotion-id");
  assert.equal(h.walletCalls.at(-1), true);
  await form.submit(event);
  await h.render().submit(event);
  assert.equal(h.creations.length, 1);
  assert.deepEqual(h.payments, [
    { promotionId: "promotion-id", paymentMethod: "Wallet", currency: "NGN" },
    { promotionId: "promotion-id", paymentMethod: "Wallet", currency: "NGN" },
  ]);
});

test("insufficient wallets, unknown costs, paid promotions and nonowners cannot submit wallet payments", async () => {
  for (const scenario of ["insufficient", "unknown-balance", "unknown-cost", "paid", "other-user"]) {
    const h = harness({ initialPromotion: scenario === "unknown-cost" ? { ...promotion, cost: undefined } : scenario === "paid" ? { ...promotion, paymentStatus: "paid", isActive: true } : promotion, userId: scenario === "other-user" ? "other" : "owner" });
    if (scenario === "insufficient") h.wallets.data[0].balance = 100;
    if (scenario === "unknown-balance") h.wallets.data[0].balance = undefined;
    const form = h.render();
    assert.equal(form.canPay, false, scenario);
    await form.submit(event);
    assert.equal(h.payments.length, 0, scenario);
  }
});

test("Paystack bypasses wallet requirements and uses the shared promotion callback URL", async () => {
  const h = harness({ initialPromotion: promotion });
  h.wallets.isError = true;
  h.render().setPaymentMethod("Card");
  const form = h.render();
  assert.equal(form.canPay, true);
  assert.equal(h.walletCalls.at(-1), false);
  await form.submit(event);
  assert.deepEqual(h.payments, [{ promotionId: "promotion-id", paymentMethod: "Card", currency: "NGN", redirectUrl: "https://example.com/dashboard/promotions/payment-complete" }]);
  assert.equal(h.creations.length, 0);
});

test("creation locks duplicate clicks and closing until the request completes", async () => {
  let finish;
  const h = harness({ create: () => new Promise((resolve) => { finish = resolve; }) });
  const form = h.render();
  const request = form.submit(event);
  await form.submit(event);
  form.close();
  assert.equal(h.creations.length, 1);
  assert.equal(h.closes.length, 0);
  finish(promotion);
  await request;
  h.render().close();
  assert.equal(h.closes.length, 1);
});

const mutationHarness = () => {
  let config;
  const messages = [], saved = [], navigation = [], invalidations = [], finished = [];
  const hook = load("src/features/promotions/hooks/usePayPromotion.ts", {
    "@tanstack/react-query": { useMutation: (value) => { config = value; return value; }, useQueryClient: () => ({ invalidateQueries: async ({ queryKey }) => invalidations.push(queryKey) }) },
    axios: { isAxiosError: () => false }, sonner: { toast: { success: (message) => messages.push(message), error: (message) => messages.push(message) } },
    "@/store/authStore": { useStore: (selector) => selector({ currentUser: { _id: "owner" } }) },
    "@/features/payments/helpers/checkoutConfirmation": { currentCheckoutReturnPath: () => "/marketplace/materials/material-id", saveCheckoutConfirmation: (...args) => saved.push(args) },
    "@/features/payments/queries/walletKeys": { walletKeys: { all: ["wallets"] } },
    "@/features/payments/queries/transactionKeys": { transactionKeys: { all: ["wallet-transactions"] } },
    "@/lib/helpers/paymentRedirect": checkout,
    "@/lib/helpers/promiseError": { promiseErrorFunction() {} },
    "../helpers/promotionCache": load("src/features/promotions/helpers/promotionCache.ts"),
    "../helpers/normalizePromotion": normalize, "../api/payPromotion": { payPromotion() {} },
  }).usePayPromotion;
  hook(() => finished.push(true));
  return { config, messages, saved, navigation, invalidations, finished };
};

test("Paystack stores its transaction reference before navigation and never reports pending activation as success", async () => {
  const previousWindow = global.window;
  const h = mutationHarness();
  global.window = { location: { assign: (url) => h.navigation.push(url) } };
  try {
    const response = { data: { paymentLink: "https://checkout.paystack.com/test", transaction: { reference: "PS-PROMO-1", status: "pending" }, promotion: { paymentStatus: "pending", isActive: false } } };
    await h.config.onSuccess(response, { paymentMethod: "Card" });
    assert.deepEqual(h.navigation, ["https://checkout.paystack.com/test"]);
    assert.equal(h.saved[0][0].data.transaction.reference, "PS-PROMO-1");
    assert.deepEqual(h.saved[0][1], { userId: "owner", kind: "promotion", returnPath: "/marketplace/materials/material-id" });
    assert.equal(h.messages.length, 0);
    assert.equal(h.config.retry, false);
    assert.ok(h.invalidations.some((key) => key[0] === "promotions"));
  } finally { global.window = previousWindow; }
});

test("wallet success claims active only when the backend confirms paid and active", async () => {
  const active = mutationHarness();
  await active.config.onSuccess({ data: { promotion: { paymentStatus: "paid", isActive: true } } }, { paymentMethod: "Wallet" });
  assert.match(active.messages[0], /now active/);
  assert.equal(active.finished.length, 1);
  const pending = mutationHarness();
  await pending.config.onSuccess({ data: { promotion: { paymentStatus: "pending", isActive: false } } }, { paymentMethod: "Wallet" });
  assert.ok(!pending.messages[0].includes("now active"));
  assert.match(pending.messages[0], /submitted/);
});
