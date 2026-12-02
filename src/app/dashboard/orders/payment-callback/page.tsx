import { PaymentConfirmationLoading } from "@/features/payments/components/PaymentConfirmationCard/PaymentConfirmationCard";
import { createPageMetadata } from "@/lib/seo/metadata";
import { Suspense } from "react";
import DashboardLayout from "@/components/templates/DashboardLayout/DashboardLayout";
import CartPaymentCallback from "@/features/payments/components/CartPaymentCallback/CartPaymentCallback";

export const metadata = createPageMetadata({"title": "Order Payment Confirmation", "description": "Order Payment Confirmation on Emilist.", "index": false});



const CartPaymentCallbackPage = () => (
  <DashboardLayout>
    <Suspense fallback={<PaymentConfirmationLoading backLabel="View Orders" />}>
      <CartPaymentCallback />
    </Suspense>
  </DashboardLayout>
);

export default CartPaymentCallbackPage;
