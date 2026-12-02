"use client";

import PaymentMethodFields from "@/features/payments/components/PaymentMethodFields/PaymentMethodFields";
import Button from "@/components/atoms/Button/Button";
import ModalWrapper from "@/components/atoms/ModalWrapper/ModalWrapper";
import { formatBudgetAmount } from "@/features/jobs/helpers/manageJobs";
import { useSubscribePlanForm, type SubscribePlanFormParams } from "../../hooks/useSubscribePlanForm";

export default function SubscribePlanModal(props: SubscribePlanFormParams) {
  const form = useSubscribePlanForm(props);
  const money = (amount: number) => formatBudgetAmount(amount, form.currency);
  return (
    <ModalWrapper open title={`Activate ${props.plan.name}`} description={form.isFree ? "Confirm activation of this free plan. No payment is required." : "Choose how you would like to pay for your subscription."} onClose={form.handleOpenChange} showCloseButton={!form.isSubmitting} className="max-w-lg!">
      <form onSubmit={form.handleSubmit} className="space-y-5 pt-5">
        <div className="rounded-xl bg-[#F0FDF5] p-4">
          <p className="text-sm text-[#4F5D75]">{props.plan.name} · {props.billingCycle}</p>
          <p className="mt-2 font-exo text-2xl font-bold text-[#125C32]">{form.isFree ? "Free" : form.price === undefined ? "Price unavailable" : money(form.price)}</p>
        </div>
        {form.yearlyUnavailable && <p role="status" className="text-sm text-[#737774]">Yearly activation is currently unavailable. Choose monthly to continue.</p>}
        {!form.isFree && <PaymentMethodFields
          name="subscription-payment-method"
          method={form.paymentMethod}
          onChange={form.setPaymentMethod}
          currency={form.currency}
          wallet={form.wallet}
          wallets={form.wallets}
          insufficientBalance={form.insufficientBalance}
          disabled={form.isSubmitting}
        />}
        <div className="flex flex-col gap-3 border-t border-[#ECECEC] pt-5 sm:flex-row">
          <Button type="submit" variant="primary" className="w-full sm:order-2 sm:flex-1" loading={form.isSubmitting} disabled={!form.canSubmit || form.isSubmitting}>{form.isFree ? "Activate Free Plan" : form.paymentMethod === "Card" ? "Continue to Paystack" : "Pay and Activate"}</Button>
          <Button variant="default" className="w-full sm:order-1 sm:w-auto" disabled={form.isSubmitting} onClick={form.handleClose}>Cancel</Button>
        </div>
      </form>
    </ModalWrapper>
  );
}
