/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const load = require("./helpers/loadSource.cjs");
const account = { _id: "bank-id", bankCode: "058", bankName: "GTBank", accountNumber: "0123456789", accountName: "Verified Person", currency: "NGN", isDefault: true };

test("saved bank APIs fetch list/detail and send only documented fields when editing or setting default", async () => {
  const calls = [];
  const api = load("src/features/payments/api/bankAccounts.ts", { "@/lib/axiosInstance": { axiosInstance: {
    get: async (...args) => { calls.push(["get", ...args]); return { data: { data: args[0].endsWith("fetch-bank-accounts") ? [account] : account } }; },
    patch: async (...args) => { calls.push(["patch", ...args]); return { data: { message: "success" } }; },
    delete: async (...args) => { calls.push(["delete", ...args]); return { data: { message: "success" } }; },
  } } });
  const saved = await api.fetchBankAccounts();
  assert.equal(saved[0].bankAccountId, "bank-id");
  assert.equal(saved[0].accountNumber, "0123456789");
  assert.equal((await api.fetchBankAccount("bank-id")).bankCode, "058");
  await api.editBankAccount("bank/id", { isDefault: true, accountName: "Do not send" });
  assert.deepEqual(calls.at(-1), ["patch", "/wallet/bank-accounts/bank%2Fid", { isDefault: true }]);
  await api.editBankAccount("bank-id", { bankCode: "058", accountNumber: "0123456789", currency: "NGN", accountName: "Do not send" });
  assert.deepEqual(calls.at(-1)[2], { bankCode: "058", accountNumber: "0123456789", currency: "NGN" });
  await api.deleteBankAccount("bank-id");
  assert.deepEqual(calls.at(-1), ["delete", "/wallet/bank-accounts/bank-id"]);
  await assert.rejects(api.editBankAccount("bank-id", {}), /Make a change/);
});

test("add account never submits an account name and surfaces API restrictions", async () => {
  let submitted;
  const { addBankAccount } = load("src/features/payments/api/addBankAccount.ts", { "@/lib/axiosInstance": { axiosInstance: { post: async (_, payload) => { submitted = payload; return { data: { message: "success" } }; } } } });
  await addBankAccount({ bankCode: "058", accountNumber: "0123456789", currency: "NGN", accountName: "Unverified" });
  assert.deepEqual(submitted, { bankCode: "058", accountNumber: "0123456789", currency: "NGN" });
  const api = load("src/features/payments/api/bankAccounts.ts", { "@/lib/axiosInstance": { axiosInstance: { delete: async () => ({ data: { status: "fail", message: "Pending withdrawal prevents deletion" } }) } } });
  await assert.rejects(api.deleteBankAccount("bank-id"), /Pending withdrawal/);
});

test("shared bank form preselects edited banks by code and preserves account-number zeros", () => {
  const state = [];
  let cursor = 0;
  const submitted = [];
  const normalized = { ...account, bankAccountId: "bank-id" };
  const hook = load("src/features/payments/hooks/useAddBankAccountForm.ts", {
    react: {
      useState: (initial) => { const index = cursor++; if (!(index in state)) state[index] = initial; return [state[index], (value) => { state[index] = value; }]; },
      useRef: (initial) => { const index = cursor++; if (!(index in state)) state[index] = { current: initial }; return state[index]; },
    },
    "./useFetchBanks": { useFetchBanks: () => ({ data: [{ bankCode: "058", bankName: "Guaranty Trust Bank" }], isPending: false, isError: false }) },
    "./useAddBankAccount": { useAddBankAccount: (_, editing) => { assert.equal(editing, normalized); return { isPending: false, mutate: (payload) => submitted.push(payload) }; } },
  }).useAddBankAccountForm;
  const render = () => { cursor = 0; return hook(() => {}, normalized); };
  assert.equal(render().selectedBank, JSON.stringify(["058", "Guaranty Trust Bank"]));
  assert.equal(render().canSubmit, false);
  render().handleAccountChange({ target: { value: "0012345678" } });
  assert.equal(render().canSubmit, true);
  render().handleSubmit({ preventDefault() {} });
  assert.deepEqual(submitted, [{ bankCode: "058", accountNumber: "0012345678", currency: "NGN" }]);
});

test("account changes invalidate account and overview caches without refetching the banks directory", async () => {
  const { QueryClient } = require("@tanstack/react-query");
  const client = new QueryClient();
  const keys = [["wallets", "bank-accounts", "viewer"], ["wallets", "bank-account", "viewer", "bank-id"], ["wallets", "overview", "viewer"], ["wallets", "banks", "viewer"]];
  for (const key of keys) client.setQueryData(key, {});
  const { invalidateBankAccounts } = load("src/features/payments/helpers/invalidateBankAccounts.ts", {
    "../queries/walletKeys": load("src/features/payments/queries/walletKeys.ts"),
  });
  await invalidateBankAccounts(client);
  for (const key of keys.slice(0, 3)) assert.equal(client.getQueryState(key).isInvalidated, true);
  assert.equal(client.getQueryState(keys[3]).isInvalidated, false);
  client.clear();
});
