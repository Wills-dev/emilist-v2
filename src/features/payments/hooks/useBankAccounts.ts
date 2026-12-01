"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { useStore } from "@/store/authStore";
import { promiseErrorFunction } from "@/lib/helpers/promiseError";
import { walletKeys } from "../queries/walletKeys";
import { invalidateBankAccounts } from "../helpers/invalidateBankAccounts";
import { fetchBankAccounts, fetchBankAccount, editBankAccount, deleteBankAccount } from "../api/bankAccounts";

export const useBankAccounts = () => {
  const userId = useStore((state) => state.currentUser?._id);
  return useQuery({ queryKey: [...walletKeys.all, "bank-accounts", userId], queryFn: ({ signal }) => fetchBankAccounts(signal), enabled: Boolean(userId), staleTime: 60_000, retry: 1 });
};
export const useBankAccount = (id: string | null) => {
  const userId = useStore((state) => state.currentUser?._id);
  return useQuery({ queryKey: [...walletKeys.all, "bank-account", userId, id], queryFn: ({ signal }) => fetchBankAccount(id!, signal), enabled: Boolean(userId && id), staleTime: 0, retry: 1 });
};
export const useBankAccountAction = (onSuccess: () => void) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: "default" | "delete" }) => action === "delete" ? deleteBankAccount(id) : editBankAccount(id, { isDefault: true }),
    retry: false,
    onSuccess: async (_, { action }) => { await invalidateBankAccounts(client); toast.success(action === "delete" ? "Bank account deleted." : "Default bank account updated."); onSuccess(); },
    onError: (error) => { if (isAxiosError(error)) promiseErrorFunction(error); else toast.error(error instanceof Error ? error.message : "Unable to update bank account."); },
  });
};
