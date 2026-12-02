"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { useStore } from "@/store/authStore";
import { currentCheckoutReturnPath, saveCheckoutConfirmation } from "@/features/payments/helpers/checkoutConfirmation";
import { walletKeys } from "@/features/payments/queries/walletKeys";
import { transactionKeys } from "@/features/payments/queries/transactionKeys";
import { getPaymentCheckoutUrl } from "@/lib/helpers/paymentRedirect";
import { promiseErrorFunction } from "@/lib/helpers/promiseError";
import { promotionRefreshKeys } from "../helpers/promotionCache";
import { isPromotionActive } from "../helpers/normalizePromotion";
import { payPromotion } from "../api/payPromotion";

export const usePayPromotion = (onFinished: () => void) => {
  const client = useQueryClient();
  const userId = useStore((state) => state.currentUser?._id);
  return useMutation({
    mutationFn: payPromotion,
    retry: false,
    onSuccess: async (response, payload) => {
      await Promise.all([...promotionRefreshKeys, walletKeys.all, transactionKeys.all].map((queryKey) => client.invalidateQueries({ queryKey })));
      if (payload.paymentMethod === "Card") {
        try {
          const checkout = getPaymentCheckoutUrl(response);
          if (!userId) throw new Error("Sign in again to continue payment.");
          saveCheckoutConfirmation(response, { userId, kind: "promotion", returnPath: currentCheckoutReturnPath() });
          window.location.assign(checkout);
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Unable to open Paystack checkout.");
          onFinished();
        }
        return;
      }
      toast.success(isPromotionActive(response) ? "Payment confirmed. Your promotion is now active." : "Promotion payment submitted. Check your payment history for confirmation.");
      onFinished();
    },
    onError: (error) => {
      if (isAxiosError(error)) promiseErrorFunction(error);
      else toast.error(error instanceof Error ? error.message : "Unable to pay for this promotion.");
    },
  });
};
