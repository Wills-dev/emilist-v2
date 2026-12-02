import { PaymentConfirmationLoading } from "@/features/payments/components/PaymentConfirmationCard/PaymentConfirmationCard";
import { createPageMetadata } from "@/lib/seo/metadata";
import { Suspense } from "react";
import DashboardLayout from "@/components/templates/DashboardLayout/DashboardLayout";
import WalletFundingReturn from "@/features/payments/components/WalletFundingReturn/WalletFundingReturn";

export const metadata = createPageMetadata({"title": "Payment Confirmation", "description": "Payment Confirmation on Emilist.", "index": false});



export default function FundingCompletePage() {
  return <DashboardLayout><Suspense fallback={<PaymentConfirmationLoading backLabel="Back to Payments" />}><WalletFundingReturn /></Suspense></DashboardLayout>;
}
