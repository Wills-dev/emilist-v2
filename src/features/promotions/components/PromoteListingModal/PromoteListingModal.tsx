"use client";

import Button from "@/components/atoms/Button/Button";
import ModalWrapper from "@/components/atoms/ModalWrapper/ModalWrapper";
import PaymentMethodFields from "@/features/payments/components/PaymentMethodFields/PaymentMethodFields";
import { formatBudgetAmount } from "@/features/jobs/helpers/manageJobs";
import { promotionCopy, promotionPlans } from "../../helpers/promotion";
import { usePromotionForm, type PromotionFormProps } from "../../hooks/usePromotionForm";

export default function PromoteListingModal(props: PromotionFormProps) {
  const form = usePromotionForm(props);
  const copy = promotionCopy[props.type];
  if (!form.isOwner) return null;
  return <ModalWrapper open title={copy.title} onClose={form.changeOpen} showCloseButton={!form.busy} className="max-w-[526px]! p-6!" headerClassName="border-b border-[#ECECEC] pb-5" titleClassName="text-[22px]!">
    <form onSubmit={form.submit} className="space-y-7 pt-5">
      {!form.promotion ? <>
        <p className="text-sm leading-6 text-[#667085] sm:text-base">{copy.description}</p>
        <fieldset disabled={form.busy} className="grid grid-cols-3 gap-2 rounded-[10px] border border-dashed border-[#D9D9D9] bg-[#F6F7F9] p-2">
          <legend className="sr-only">Promotion duration</legend>
          {promotionPlans.map((plan) => <label key={plan.duration} className={`relative flex cursor-pointer flex-col items-center gap-2 rounded-md border px-1 py-4 text-center transition-colors focus-within:ring-2 focus-within:ring-[#25C269] ${form.duration === plan.duration ? "border-[#25C269] bg-[#F0FDF5] text-[#25C269]" : "border-[#F1F2F9] bg-white text-[#5E625F]"} ${form.busy ? "cursor-wait opacity-60" : ""}`}>
            <input type="radio" name="promotion-duration" value={plan.duration} checked={form.duration === plan.duration} onChange={() => form.setDuration(plan.duration)} className="sr-only" />
            <span className="text-sm font-semibold">{plan.duration} days</span>
          </label>)}
        </fieldset>
        <p className="text-xs text-[#737774]">Review the promotion cost before making payment. Your campaign starts once payment is confirmed.</p>
      </> : <>
        <div className="space-y-2 rounded-xl bg-[#F0FDF5] p-4">
          <p className="text-sm text-[#4F5D75]">{form.promotion.duration}-day promotion</p>
          <p className="font-exo text-2xl font-bold text-[#125C32]">{form.promotion.cost === undefined ? "Price unavailable" : formatBudgetAmount(form.promotion.cost, form.currency)}</p>
          <p className="text-xs text-[#707471]">Your campaign starts once payment is confirmed.</p>
        </div>
        {form.promotion.isActive || form.promotion.paymentStatus === "paid" ? <p role="status" className="text-sm text-[#18A154]">This promotion has already been paid for.</p> : <PaymentMethodFields name="promotion-payment-method" method={form.paymentMethod} onChange={form.setPaymentMethod} currency={form.currency} wallet={form.wallet} wallets={form.wallets} insufficientBalance={form.insufficientBalance} disabled={form.busy} />}
      </>}
      <div className="flex gap-3 pt-1">
        <Button type="button" variant="default" className="h-12 flex-1 bg-white" disabled={form.busy} onClick={form.close}>Cancel</Button>
        <Button type="submit" variant="primary" className="h-12 flex-1 max-sm:px-3" loading={form.busy} disabled={form.busy || (Boolean(form.promotion) && !form.canPay)}>{!form.promotion ? "Continue" : form.paymentMethod === "Card" ? "Continue to Paystack" : "Pay and Promote"}</Button>
      </div>
    </form>
  </ModalWrapper>;
}
