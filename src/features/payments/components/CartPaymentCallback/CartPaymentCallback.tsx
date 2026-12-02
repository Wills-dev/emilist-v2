"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import PaymentConfirmationCard, { PaymentConfirmationLoading } from "../PaymentConfirmationCard/PaymentConfirmationCard";
import { fetchOrder } from "@/features/orders/api/orders";
import { orderKeys } from "@/features/orders/queries/orderKeys";
import { routes } from "@/lib/helpers/routes";
import { useStore } from "@/store/authStore";
import { verifyPaystackPayment } from "../../api/fetchTransactions";
import { transactionKeys } from "../../queries/transactionKeys";

const subscribeHydration = () => () => {};
const hydratedClient = () => true;
const hydratedServer = () => false;

const CartPaymentCallback = () => {
  const searchParams = useSearchParams();
  const userId = useStore((state) => state.currentUser?._id);
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    hydratedClient,
    hydratedServer,
  );
  const reference =
    searchParams.get("reference") || searchParams.get("trxref") || "";
  const orderId = searchParams.get("orderId") || "";

  if (!hydrated || !userId) return <PaymentConfirmationLoading backLabel="View Orders" />;

  return (
    <OrderPaymentConfirmation
      key={`${userId}:${orderId}:${reference}`}
      userId={userId}
      orderId={orderId}
      reference={reference}
    />
  );
};

const OrderPaymentConfirmation = ({
  userId,
  orderId,
  reference,
}: {
  userId: string;
  orderId: string;
  reference: string;
}) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isCheckingAgain, setIsCheckingAgain] = useState(false);
  const order = useQuery({
    queryKey: orderKeys.detail(userId, orderId),
    queryFn: () => fetchOrder(orderId),
    enabled: Boolean(userId && orderId),
    retry: false,
    staleTime: 0,
  });
  const refetchOrder = order.refetch;
  const verification = useQuery({
    queryKey: transactionKeys.verification(userId, reference),
    queryFn: () => verifyPaystackPayment(reference),
    enabled: Boolean(userId && orderId && reference),
    retry: false,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
  const successful = order.data?.paymentStatus === "paid";
  const failed = order.data?.paymentStatus === "failed";
  const checking =
    isCheckingAgain ||
    (Boolean(orderId) && order.isPending) ||
    (Boolean(reference) && verification.isPending && !successful);
  const error = !orderId || order.isError;

  useEffect(() => {
    if (successful) {
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: orderKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
      ]);
    }
  }, [queryClient, successful]);

  useEffect(() => {
    if (
      orderId &&
      reference &&
      (verification.isSuccess || verification.isError)
    ) {
      void refetchOrder();
    }
  }, [
    orderId,
    refetchOrder,
    reference,
    verification.dataUpdatedAt,
    verification.errorUpdatedAt,
    verification.isError,
    verification.isSuccess,
  ]);

  const checkAgain = async () => {
    setIsCheckingAgain(true);
    try {
      if (reference) await verification.refetch();
      await refetchOrder();
    } finally {
      setIsCheckingAgain(false);
    }
  };

  const title = !orderId
    ? "Order reference unavailable"
    : error
      ? "Unable to confirm payment"
      : checking
        ? "Checking your payment…"
        : successful
          ? "Order payment successful"
          : failed
            ? "Payment failed"
            : "Payment is awaiting confirmation";

  const description = !orderId
    ? "Return to your orders to review your payment status."
    : error
      ? "We couldn’t confirm this order. Check its status before starting another payment."
      : successful
        ? "Your payment is confirmed. Your order and payment status will be available in your orders."
        : failed
          ? "This payment was not successful. Review the order status before trying again."
          : "Confirmation may take a little longer. You can check again without starting another payment.";

  return <PaymentConfirmationCard
    state={error ? "error" : checking ? "checking" : successful ? "success" : failed ? "failed" : "pending"}
    title={title}
    description={checking ? "Please wait while we confirm your payment." : description}
    details={<>
      {orderId && <p>Order: {orderId}</p>}
      {reference && <p>Reference: {reference}</p>}
      {order.isError && <p role="alert" className="text-sm text-[#737774]">Unable to fetch the latest order status. Return to your orders to retry.</p>}
    </>}
    onRetry={orderId && !successful && !failed && !checking ? () => void checkAgain() : undefined}
    retryBusy={isCheckingAgain}
    backLabel="View Orders"
    onBack={() => router.replace(routes.dashboardLinks.orders)}
  />;
};

export default CartPaymentCallback;
