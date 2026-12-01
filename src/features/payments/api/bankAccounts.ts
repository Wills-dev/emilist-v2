import { axiosInstance } from "@/lib/axiosInstance";
import type { PayoutBankAccount, WalletActionResponse } from "../types/payouts";

export const normalizeBankAccount = (value: unknown): PayoutBankAccount => {
  const item = value as Record<string, unknown>;
  const id = item?.bankAccountId ?? item?._id ?? item?.id;
  if (typeof id !== "string" || !id || typeof item.accountNumber !== "string") throw new Error("Unable to read the bank account.");
  return { bankAccountId: id, bankCode: String(item.bankCode ?? ""), bankName: String(item.bankName ?? ""), accountNumber: item.accountNumber, accountName: String(item.accountName ?? ""), currency: String(item.currency ?? "NGN"), isDefault: item.isDefault === true };
};
export const fetchBankAccounts = async (signal?: AbortSignal) => {
  const { data } = await axiosInstance.get("/wallet/fetch-bank-accounts", { signal });
  const items = Array.isArray(data.data) ? data.data : data.data?.bankAccounts;
  if (!Array.isArray(items)) throw new Error("Unable to read saved bank accounts.");
  return items.map(normalizeBankAccount);
};
export const fetchBankAccount = async (id: string, signal?: AbortSignal) => {
  const { data } = await axiosInstance.get(`/wallet/bank-accounts/${encodeURIComponent(id)}`, { signal });
  const account = normalizeBankAccount(data.data?.bankAccount ?? data.data);
  if (account.bankAccountId !== id) throw new Error("The returned bank account does not match your selection.");
  return account;
};
export type EditBankAccountPayload = { bankCode?: string; accountNumber?: string; currency?: string; isDefault?: boolean };
const checked = (data: WalletActionResponse) => {
  if (data.success === false || data.status === false || ["fail", "failed", "error"].includes(String(data.status))) throw new Error(data.message || "Unable to update bank account.");
  return data;
};
export const editBankAccount = async (id: string, payload: EditBankAccountPayload) => {
  // Explicitly select API fields so accountName and other form state cannot leak into the request.
  const fields = Object.fromEntries(Object.entries(payload).filter(([key, value]) => ["bankCode", "accountNumber", "currency", "isDefault"].includes(key) && value !== undefined));
  if (!id || !Object.keys(fields).length) throw new Error("Make a change before saving.");
  const { data } = await axiosInstance.patch(`/wallet/bank-accounts/${encodeURIComponent(id)}`, fields);
  return checked(data);
};
export const deleteBankAccount = async (id: string) => {
  const { data } = await axiosInstance.delete(`/wallet/bank-accounts/${encodeURIComponent(id)}`);
  return checked(data);
};
