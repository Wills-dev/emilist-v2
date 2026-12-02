import { PaymentConfirmationLoading } from "@/features/payments/components/PaymentConfirmationCard/PaymentConfirmationCard";
import { Suspense } from "react";
import { createPageMetadata } from "@/lib/seo/metadata";
import DashboardLayout from "@/components/templates/DashboardLayout/DashboardLayout";
import CheckoutConfirmationPage from "@/features/payments/components/CheckoutConfirmationPage/CheckoutConfirmationPage";

export const metadata = createPageMetadata({ title: "Promotion Payment Confirmation", description: "Confirm your promotion payment on Emilist.", index: false });

export default function PromotionPaymentCompletePage() {
  return <DashboardLayout><Suspense fallback={<PaymentConfirmationLoading backLabel="Back to Listing" />}><CheckoutConfirmationPage kind="promotion" /></Suspense></DashboardLayout>;
}
