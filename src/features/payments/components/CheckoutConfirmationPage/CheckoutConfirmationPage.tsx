"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useStore } from "@/store/authStore";
import PaymentConfirmationCard, { PaymentConfirmationLoading } from "../PaymentConfirmationCard/PaymentConfirmationCard";
import { jobKeys } from "@/features/jobs/queries/jobKeys";
import { subscriptionKeys } from "@/features/subscriptions/queries/subscriptionKeys";
import { promotionRefreshKeys } from "@/features/promotions/helpers/promotionCache";
import { verifyPaystackPayment } from "../../api/fetchTransactions";
import { normalizeTransactionStatus, transactionRecord } from "../../helpers/normalizeTransactions";
import { clearCheckoutConfirmation, getCheckoutSnapshot, parseCheckoutConfirmation, subscribeCheckoutConfirmation, type CheckoutConfirmation, type CheckoutKind } from "../../helpers/checkoutConfirmation";
import { useWalletTransaction } from "../../hooks/useWalletTransactions";
import { transactionKeys } from "../../queries/transactionKeys";
import { walletKeys } from "../../queries/walletKeys";

const checkoutCopy = {
  job: { title: "Job payment successful", backLabel: "Back to Job", description: "Your payment has been confirmed. Your job invoices and payment details will refresh when you return." },
  subscription: { title: "Subscription payment successful", backLabel: "Back to Subscriptions", description: "Your payment has been confirmed. Your current subscription and history will refresh when you return." },
  promotion: { title: "Promotion payment successful", backLabel: "Back to Listing", description: "Your payment has been confirmed. Your promotion starts from the payment confirmation time." },
};

const subscribeHydration = () => () => {};
const hydratedClient = () => true;
const hydratedServer = () => false;

export default function CheckoutConfirmationPage({ kind }: { kind: CheckoutKind }) {
  const searchParams = useSearchParams();
  const userId = useStore((state) => state.currentUser?._id);
  const hydrated = useSyncExternalStore(subscribeHydration, hydratedClient, hydratedServer);
  const raw = useSyncExternalStore(subscribeCheckoutConfirmation, () => getCheckoutSnapshot(kind), () => null);
  if (!hydrated || !userId) return <PaymentConfirmationLoading backLabel={checkoutCopy[kind].backLabel} />;
  const returnedReference = searchParams.get("reference") || searchParams.get("trxref");
  const jobId = searchParams.get("jobId");
  return <ConfirmationContent key={`${kind}:${userId}`} kind={kind} userId={userId} initialContext={parseCheckoutConfirmation(raw, kind, userId)} returnedReference={returnedReference} fallbackPath={kind === "promotion" ? "/dashboard/reports?tab=insights" : kind === "subscription" ? "/dashboard/settings?tab=subscriptions" : jobId ? `/dashboard/jobs/${encodeURIComponent(jobId)}?section=payments` : "/dashboard/jobs"} />;
}

function ConfirmationContent({ kind, userId, initialContext, returnedReference, fallbackPath }: {
  kind: CheckoutKind;
  userId: string;
  initialContext: CheckoutConfirmation | null;
  returnedReference: string | null;
  fallbackPath: string;
}) {
  const [context] = useState(initialContext);
  const router = useRouter();
  const queryClient = useQueryClient();
  const reference = context?.reference || returnedReference || "";
  const mismatch = Boolean(context?.reference && returnedReference && context.reference !== returnedReference);
  const verification = useQuery({
    queryKey: transactionKeys.verification(userId, reference),
    queryFn: () => verifyPaystackPayment(reference),
    enabled: Boolean(reference && !mismatch),
    retry: false, staleTime: Infinity, refetchOnMount: false, refetchOnWindowFocus: false,
  });
  const verified = transactionRecord(verification.data);
  const transactionId = context?.transactionId || (typeof verified._id === "string" ? verified._id : typeof verified.transactionId === "string" ? verified.transactionId : "");
  const transaction = useWalletTransaction(transactionId, verification.isSuccess && !mismatch);
  const status = transaction.data?.status ?? (verification.isSuccess ? normalizeTransactionStatus(verified.status) : "unknown");
  const successful = status === "successful";
  const failed = status === "failed";
  const checking = !mismatch && Boolean(reference) && (verification.isPending || (verification.isSuccess && Boolean(transactionId) && transaction.isPending));
  const error = mismatch || verification.isError || transaction.isError;
  const refresh = useQuery({
    queryKey: [...transactionKeys.all, "checkout-refresh", kind, userId, reference, status],
    queryFn: async () => {
      await Promise.all([
        ...(kind === "promotion" ? promotionRefreshKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })) : [queryClient.invalidateQueries({ queryKey: kind === "job" ? jobKeys.all : subscriptionKeys.all })]),
        ...(kind === "subscription" ? [queryClient.invalidateQueries({ queryKey: ["dashboard-overview", userId] })] : []),
        queryClient.invalidateQueries({ queryKey: walletKeys.all }),
        queryClient.invalidateQueries({ queryKey: [...transactionKeys.all, "list"] }),
      ]);
      return true;
    },
    enabled: !mismatch && verification.isSuccess && (!transactionId || transaction.isSuccess),
    retry: false, staleTime: Infinity, refetchOnMount: false, refetchOnWindowFocus: false,
  });
  useEffect(() => {
    if (!error && (successful || failed) && refresh.isSuccess && context) clearCheckoutConfirmation(context);
  }, [error, successful, failed, refresh.isSuccess, context]);
  const copy = checkoutCopy[kind];
  const title = !reference ? "Payment reference unavailable" : mismatch ? "Payment reference does not match" : error ? "Unable to confirm payment" : checking ? "Checking your payment…" : successful ? copy.title : failed ? "Payment failed" : "Payment is awaiting confirmation";
  return <PaymentConfirmationCard
    state={error ? "error" : checking ? "checking" : successful ? "success" : failed ? "failed" : "pending"}
    title={title}
    description={checking ? "Please wait while we confirm your payment." : error ? "We couldn’t confirm this payment. Check its status before starting another payment." : !reference ? "Return to your dashboard to review the payment status." : successful ? copy.description : failed ? "This payment was not successful. Review your payment history before trying again." : "Confirmation may take a little longer. You can check again without making another payment."}
    details={<>
      {reference && <p>Reference: {reference}</p>}
      {refresh.isError && <p role="alert" className="text-sm text-[#737774]">Unable to refresh your details. Return to the dashboard to retry.</p>}
    </>}
    onRetry={reference && !mismatch && !checking && !successful && !failed ? () => { if (verification.isError) void verification.refetch(); else if (transactionId) void transaction.refetch(); else void verification.refetch(); } : undefined}
    backLabel={copy.backLabel}
    onBack={() => router.replace(context?.returnPath || fallbackPath)}
  />;
}
