"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { useStore } from "@/store/authStore";
import { useFetchWallets } from "@/features/payments/hooks/useFetchWallets";
import { getPaymentReturnUrl } from "@/lib/helpers/paymentRedirect";
import { canPromote, type PromotionType } from "../helpers/promotion";
import type { Promotion, PromotionPaymentMethod } from "../types";
import { useCreatePromotion } from "./useCreatePromotion";
import { usePayPromotion } from "./usePayPromotion";

export interface PromotionFormProps {
  id: string;
  type: PromotionType;
  ownerId: string;
  onClose: () => void;
  initialPromotion?: Promotion;
  onCreated?: (promotion: Promotion) => void;
  onFinished?: () => void;
}

export const usePromotionForm = ({ id, type, ownerId, onClose, initialPromotion, onCreated, onFinished }: PromotionFormProps) => {
  const userId = useStore((state) => state.currentUser?._id);
  const isOwner = canPromote(userId, ownerId);
  const [duration, setDuration] = useState(7);
  const [promotion, setPromotion] = useState<Promotion | undefined>(initialPromotion);
  const [paymentMethod, setPaymentMethod] = useState<PromotionPaymentMethod>("Wallet");
  const submitting = useRef(false);
  const campaign = useCreatePromotion();
  const payment = usePayPromotion(() => { onFinished?.(); onClose(); });
  const wallets = useFetchWallets(Boolean(isOwner && promotion && promotion.cost !== undefined && !promotion.isActive && promotion.paymentStatus !== "paid" && paymentMethod === "Wallet"));
  const currency = promotion?.currency ?? "NGN";
  const wallet = wallets.data?.find((item) => item.currency === currency);
  const insufficientBalance = promotion?.cost !== undefined && wallet?.balance !== undefined && wallet.balance < promotion.cost;
  const canPay = Boolean(isOwner && promotion && promotion.cost !== undefined && !promotion.isActive && promotion.paymentStatus !== "paid" &&
    (paymentMethod === "Card" || (!wallets.isPending && !wallets.isError && wallet?.balance !== undefined && !insufficientBalance)));
  const busy = campaign.isPending || payment.isPending;
  const close = () => { if (!busy && !submitting.current) onClose(); };
  const changeOpen = (open: boolean) => { if (!open) close(); };
  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isOwner || !id || busy || submitting.current) return;
    if (promotion && !canPay) return;
    submitting.current = true;
    try {
      if (!promotion) {
        const created = await campaign.mutateAsync({ id, type, duration });
        setPromotion(created);
        onCreated?.(created);
      } else {
        await payment.mutateAsync({
          promotionId: promotion.id, paymentMethod, currency,
          ...(paymentMethod === "Card" ? { redirectUrl: getPaymentReturnUrl("/dashboard/promotions/payment-complete") } : {}),
        });
      }
    } catch { /* Mutations display errors. Preserve the promotion ID so payment retries never create another campaign. */ }
    finally { submitting.current = false; }
  };
  return { isOwner, duration, setDuration, promotion, paymentMethod, setPaymentMethod, wallets, currency, wallet, insufficientBalance, canPay, busy, close, changeOpen, submit };
};
