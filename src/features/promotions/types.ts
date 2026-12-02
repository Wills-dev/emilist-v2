import type { PaymentCheckoutResponse } from "@/lib/helpers/paymentRedirect";

export interface Promotion {
  id: string;
  duration: number;
  cost?: number;
  currency: string;
  paymentStatus?: string;
  isActive: boolean;
}
export type PromotionPaymentMethod = "Wallet" | "Card";
export interface PromotionPaymentPayload {
  promotionId: string;
  paymentMethod: PromotionPaymentMethod;
  currency: string;
  redirectUrl?: string;
}
export interface PromotionPaymentResponse extends PaymentCheckoutResponse {
  data?: PaymentCheckoutResponse["data"] & {
    promotion?: { paymentStatus?: string; isActive?: boolean };
  };
}
