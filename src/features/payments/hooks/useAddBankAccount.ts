"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { promiseErrorFunction } from "@/lib/helpers/promiseError";
import { addBankAccount } from "../api/addBankAccount";
import { invalidateBankAccounts } from "../helpers/invalidateBankAccounts";
import { editBankAccount } from "../api/bankAccounts";
import type { AddBankAccountPayload, PayoutBankAccount } from "../types/payouts";

export const useAddBankAccount = (onSuccess: () => void, account?: PayoutBankAccount) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AddBankAccountPayload) => account ? editBankAccount(account.bankAccountId, { ...payload, currency: account.currency }) : addBankAccount(payload),
    retry: false,
    onSuccess: async () => {
      await invalidateBankAccounts(queryClient);
      toast.success(account ? "Bank account updated." : "Bank account added.");
      onSuccess();
    },
    onError: (error) => {
      if (isAxiosError(error)) promiseErrorFunction(error);
      else toast.error(error instanceof Error ? error.message : "Unable to add bank account.");
    },
  });
};
