import { axiosInstance } from "@/lib/axiosInstance";
import type { PromotionPaymentPayload, PromotionPaymentResponse } from "../types";

export const payPromotion = async ({ promotionId, paymentMethod, currency, redirectUrl }: PromotionPaymentPayload) => {
  if (!promotionId.trim() || !["Wallet", "Card"].includes(paymentMethod) || !currency.trim()) throw new Error("Select a valid promotion and payment method.");
  if (paymentMethod === "Card" && !redirectUrl) throw new Error("The payment return URL is unavailable.");
  const { data } = await axiosInstance.post<PromotionPaymentResponse>(`/subscription/promotions/${encodeURIComponent(promotionId)}/pay`, {
    paymentMethod, currency,
    ...(paymentMethod === "Card" ? { redirectUrl } : {}),
  });
  if (data.success === false || data.status === false || ["fail", "failed", "error"].includes(String(data.status))) throw new Error(data.message || "Unable to pay for this promotion.");
  return data;
};
