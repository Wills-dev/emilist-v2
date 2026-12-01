"use client";

import { useRef, useState, type ChangeEvent, type SubmitEvent } from "react";
import { useFetchBanks } from "./useFetchBanks";
import { useAddBankAccount } from "./useAddBankAccount";
import type { PayoutBankAccount } from "../types/payouts";

export const useAddBankAccountForm = (onClose: () => void, account?: PayoutBankAccount) => {
  const [selectedBank, setSelectedBank] = useState(account ? JSON.stringify([account.bankCode, account.bankName]) : "");
  const [accountNumber, setAccountNumber] = useState(account?.accountNumber ?? "");
  const banks = useFetchBanks();
  const matchingBank = banks.data?.find((bank) => JSON.stringify([bank.bankCode, bank.bankName]) === selectedBank)
    ?? (account && selectedBank === JSON.stringify([account.bankCode, account.bankName]) ? banks.data?.find((bank) => bank.bankCode === account.bankCode || (!account.bankCode && bank.bankName.toLowerCase() === account.bankName.toLowerCase())) : undefined);
  const bankCode = matchingBank?.bankCode ?? "";
  const displayedBank = matchingBank ? JSON.stringify([matchingBank.bankCode, matchingBank.bankName]) : selectedBank;
  const mutation = useAddBankAccount(onClose, account);
  const submitting = useRef(false);
  const changed = !account || bankCode !== account.bankCode || accountNumber !== account.accountNumber;
  const canSubmit = changed && !banks.isPending && !banks.isError && Boolean(banks.data?.some((bank) => bank.bankCode === bankCode)) && /^\d{10}$/.test(accountNumber);
  const handleAccountChange = (event: ChangeEvent<HTMLInputElement>) => setAccountNumber(event.target.value.replace(/\D/g, "").slice(0, 10));
  const handleClose = () => { if (!submitting.current && !mutation.isPending) onClose(); };
  const handleOpenChange = (open: boolean) => { if (!open) handleClose(); };
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit || mutation.isPending || submitting.current) return;
    submitting.current = true;
    mutation.mutate({ bankCode, accountNumber, currency: "NGN" }, { onSettled: () => { submitting.current = false; } });
  };
  return { selectedBank: displayedBank, setSelectedBank, accountNumber, handleAccountChange, banks, canSubmit, isSubmitting: mutation.isPending, handleClose, handleOpenChange, handleSubmit };
};
