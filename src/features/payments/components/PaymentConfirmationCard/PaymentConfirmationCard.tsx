import type { ReactNode } from "react";
import { CircleCheck, CircleX, Clock3, LoaderCircle } from "lucide-react";
import Button from "@/components/atoms/Button/Button";
import Container from "@/components/atoms/Container/Container";

type ConfirmationState = "checking" | "success" | "failed" | "error" | "pending";
interface Props {
  state: ConfirmationState;
  title: string;
  description: string;
  details?: ReactNode;
  backLabel: string;
  onBack?: () => void;
  onRetry?: () => void;
  retryBusy?: boolean;
}

export default function PaymentConfirmationCard({ state, title, description, details, backLabel, onBack, onRetry, retryBusy }: Props) {
  const Icon = state === "checking" ? LoaderCircle : state === "success" ? CircleCheck : state === "failed" || state === "error" ? CircleX : Clock3;
  return (
    <Container variant="small" className="flex min-h-[calc(100svh-5rem)] items-center justify-center py-8">
      <section aria-busy={state === "checking" || undefined} className="mx-auto grid w-full max-w-lg gap-4 rounded-xl bg-white p-6 text-center">
        <div className={`mx-auto flex size-20 items-center justify-center rounded-full transition-colors duration-200 ${state === "success" ? "bg-[#EAFBF1]" : "bg-[#F4F7F5]"}`}>
          <Icon key={state} className={`size-12 ${state === "failed" || state === "error" ? "text-[#FF547D]" : state === "pending" ? "text-[#737774]" : "text-[#18A154]"} ${state === "checking" ? "motion-safe:animate-spin" : "motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"}`} aria-hidden="true" strokeWidth={1.75} />
        </div>
        <h1 aria-live="polite" aria-atomic="true" className="flex min-h-14 items-center justify-center font-exo text-xl font-semibold leading-7 text-[#303632]">{title}</h1>
        <p className="min-h-24 text-sm leading-6 text-[#737774]">{description}</p>
        <div className="min-h-16 space-y-2 text-xs text-[#8A8D8B] wrap-anywhere">{details}</div>
        <div className="space-y-3">
          <div className="h-12">{onRetry && <Button variant="default" className="h-12 w-full" loading={retryBusy} onClick={onRetry}>Check Again</Button>}</div>
          <Button variant="primary" className="h-12 w-full" disabled={!onBack} onClick={onBack}>{backLabel}</Button>
        </div>
      </section>
    </Container>
  );
}

export function PaymentConfirmationLoading({ backLabel = "Back to Payments" }: { backLabel?: string }) {
  return <PaymentConfirmationCard state="checking" title="Checking your payment…" description="Please wait while we confirm your payment." backLabel={backLabel} />;
}
