"use client";

import { CreditCard, Wallet } from "lucide-react";
import { formatBudgetAmount } from "@/features/jobs/helpers/manageJobs";

interface Props {
  name: string;
  method: "Wallet" | "Card";
  onChange: (method: "Wallet" | "Card") => void;
  currency: string;
  wallet?: { balance?: number };
  wallets: { isPending: boolean; isError: boolean; refetch: () => unknown };
  insufficientBalance: boolean;
  disabled?: boolean;
}

export default function PaymentMethodFields({ name, method, onChange, currency, wallet, wallets, insufficientBalance, disabled }: Props) {
  return <fieldset disabled={disabled} className="space-y-4">
    <legend className="mb-3 text-sm font-medium text-[#303632]">Payment method</legend>
    <div className="grid grid-cols-2 gap-3">{(["Wallet", "Card"] as const).map((value) => {
      const Icon = value === "Wallet" ? Wallet : CreditCard;
      return <label key={value} className={`flex cursor-pointer items-center gap-2 rounded-xl border p-4 text-sm ${method === value ? "border-[#18A154] bg-[#F0FDF5] text-[#125C32]" : "border-[#EDEEF0] text-[#707471]"}`}>
        <input type="radio" name={name} value={value} checked={method === value} onChange={() => onChange(value)} className="accent-[#18A154]" /><Icon className="size-4" />{value === "Card" ? "Paystack" : value}
      </label>;
    })}</div>
    {method === "Wallet" ? <div aria-live="polite" className="space-y-2 rounded-xl bg-[#F9F9F9] p-4 text-sm text-[#707471]">
      {wallets.isPending ? <p>Loading wallets…</p> : wallets.isError ? <><p>Unable to load wallets. Retry or choose Paystack.</p><button type="button" onClick={() => void wallets.refetch()} className="text-[#18A154] underline">Retry</button></> : !wallet ? <p>Create and fund a {currency} wallet, or choose Paystack.</p> : <>
        <p>{currency} wallet balance: <strong>{wallet.balance === undefined ? "Unavailable" : formatBudgetAmount(wallet.balance, currency)}</strong></p>
        {insufficientBalance && <p className="text-[#DC3545]">Insufficient balance. Fund your wallet or choose Paystack.</p>}
      </>}
    </div> : <p className="text-sm text-[#707471]">You’ll be redirected to Paystack to complete your payment.</p>}
  </fieldset>;
}
