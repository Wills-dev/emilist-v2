"use client";

import HandIcon from "../icons/HandIcon/HandIcon";
import { useRateReviewHelpfulness } from "@/features/materials/hooks/useRateReviewHelpfulness";

const ReviewCommentActions = ({
  variant,
  id,
  readOnly = false,
  helpfulCount,
  notHelpfulCount,
  isHelpful,
  isNotHelpful,
}: {
  variant: "small" | "large";
  id: string;
  readOnly?: boolean;
  helpfulCount?: number;
  notHelpfulCount?: number;
  isHelpful?: boolean;
  isNotHelpful?: boolean;
}) => {
  const variants = {
    small: "text-xs",
    large: "sm:text-sm text-xs",
  };

  const styles = variants[variant];
  const { rateHelpfulness, isPending, pendingValue, vote } =
    useRateReviewHelpfulness(id);
  const helpful = isHelpful ?? vote?.isHelpful ?? false;
  const notHelpful = isNotHelpful ?? vote?.isNotHelpful ?? false;
  const helpfulTotal = helpfulCount ?? vote?.helpfulCount;
  const notHelpfulTotal = notHelpfulCount ?? vote?.notHelpfulCount;

  return (
    <div className={`flex flex-nowrap items-center ${variant === "small" ? "gap-4" : "gap-4 sm:gap-6"}`}>
      <button
        type="button"
        onClick={() => { if (!readOnly) rateHelpfulness(true); }}
        aria-disabled={readOnly}
        aria-pressed={helpful}
        title={readOnly ? "Helpfulness voting is not available for this review type." : undefined}
        disabled={isPending}
        aria-busy={isPending && pendingValue === true}
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[#25C269] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="text-xl">
          <HandIcon />
        </span>
        <span className={`${styles} ${helpful ? "underline decoration-2 underline-offset-4" : ""}`}>Helpful{helpfulTotal !== undefined ? ` (${helpfulTotal})` : ""}</span>
      </button>
      <button
        type="button"
        onClick={() => { if (!readOnly) rateHelpfulness(false); }}
        aria-disabled={readOnly}
        aria-pressed={notHelpful}
        title={readOnly ? "Helpfulness voting is not available for this review type." : undefined}
        disabled={isPending}
        aria-busy={isPending && pendingValue === false}
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[#FF5D7A] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="text-xl rotate-180">
          <HandIcon />
        </span>
        <span className={`${styles} ${notHelpful ? "underline decoration-2 underline-offset-4" : ""}`}>Not Helpful{notHelpfulTotal !== undefined ? ` (${notHelpfulTotal})` : ""}</span>
      </button>
    </div>
  );
};

export default ReviewCommentActions;
