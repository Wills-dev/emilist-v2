"use client";
import { useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import ModalWrapper from "@/components/atoms/ModalWrapper/ModalWrapper";
import EmptyState from "@/components/molecules/EmptyState/EmptyState";
import { Skeleton } from "@/components/ui/skeleton/skeleton";
import { useBankAccounts, useBankAccount, useBankAccountAction } from "../../hooks/useBankAccounts";
import type { PayoutBankAccount } from "../../types/payouts";
import AddBankAccountModal from "../AddBankAccountModal/AddBankAccountModal";

export default function BankAccountsPanel() {
  const accounts = useBankAccounts();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const edit = useBankAccount(editingId);
  const [target, setTarget] = useState<{ account: PayoutBankAccount; action: "default" | "delete" } | null>(null);
  const changing = useRef(false);
  const mutation = useBankAccountAction(() => setTarget(null));
  const confirm = () => {
    if (!target || changing.current) return;
    changing.current = true;
    mutation.mutate({ id: target.account.bankAccountId, action: target.action }, { onSettled: () => { changing.current = false; } });
  };
  const closeConfirmation = () => { if (!changing.current) setTarget(null); };
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-exo text-lg font-semibold">Bank accounts</h2><Button variant="primary" className="h-10 text-sm" onClick={() => setAdding(true)}>Add bank account</Button></div>
    {accounts.isPending ? <div aria-label="Loading bank accounts" role="status" className="space-y-3"><Skeleton className="h-36 w-full" /><Skeleton className="h-36 w-full" /></div> : accounts.isError ? <EmptyState title="Unable to load bank accounts" description="Please try again." actionLabel="Try again" onAction={() => void accounts.refetch()} /> : !accounts.data?.length ? <EmptyState title="No bank accounts yet" description="Add a bank account to receive wallet withdrawals." /> : <div className="grid gap-4 xl:grid-cols-2">{accounts.data.map((account) => <article key={account.bankAccountId} className="space-y-4 rounded-lg border border-[#ECECEC] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-exo font-semibold">{account.bankName || "N/A"}</h3>{account.isDefault && <span className="rounded-full bg-[#F0FDF5] px-3 py-1 text-xs text-[#18A154]">Default</span>}</div>
      <dl className="space-y-2 text-sm"><div><dt className="text-[#737774]">Account number</dt><dd>{account.accountNumber}</dd></div><div><dt className="text-[#737774]">Verified account name</dt><dd>{account.accountName || "N/A"}</dd></div><div><dt className="text-[#737774]">Currency</dt><dd>{account.currency}</dd></div></dl>
      <div className="flex flex-wrap gap-3 border-t border-[#ECECEC] pt-4"><button type="button" disabled={mutation.isPending} onClick={() => setEditingId(account.bankAccountId)} className="text-sm text-[#6667FF] underline">Edit</button>{!account.isDefault && <button type="button" disabled={mutation.isPending} onClick={() => setTarget({ account, action: "default" })} className="text-sm text-[#18A154] underline">Make default</button>}<button type="button" disabled={mutation.isPending} onClick={() => setTarget({ account, action: "delete" })} className="text-sm text-[#FF5D7A] underline">Delete</button></div>
    </article>)}</div>}
    {adding && <AddBankAccountModal onClose={() => setAdding(false)} />}
    {editingId && (edit.data && !edit.isError ? <AddBankAccountModal key={edit.data.bankAccountId} account={edit.data} onClose={() => setEditingId(null)} /> : <ModalWrapper open title="Edit bank account" onClose={(open) => { if (!open) setEditingId(null); }} className="max-w-lg!">{edit.isError ? <EmptyState title="Unable to load bank account" description="Please try again." actionLabel="Try again" onAction={() => void edit.refetch()} /> : <p role="status" className="py-8 text-sm text-[#737774]">Loading bank account…</p>}</ModalWrapper>)}
    {target && <ModalWrapper open title={target.action === "delete" ? "Delete bank account" : "Change default bank account"} onClose={(open) => { if (!open) closeConfirmation(); }} showCloseButton={!mutation.isPending} className="max-w-md!">
      <p className="pt-5 text-sm leading-6 text-[#737774]">{target.action === "delete" ? `Delete ${target.account.bankName} account ending ${target.account.accountNumber.slice(-4)}? Accounts with pending or processing withdrawals cannot be deleted. If this is your default, the newest remaining account will become the default.` : `Use ${target.account.bankName} account ending ${target.account.accountNumber.slice(-4)} as your default payout account?`}</p>
      <div className="flex gap-3 pt-5"><Button variant="default" disabled={mutation.isPending} className="h-11 flex-1" onClick={closeConfirmation}>Cancel</Button><Button variant={target.action === "delete" ? "danger" : "primary"} className="h-11 flex-1" loading={mutation.isPending} onClick={confirm}>Confirm</Button></div>
    </ModalWrapper>}
  </section>;
}
