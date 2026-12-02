"use client";

import HandIcon from "../icons/HandIcon/HandIcon";
import { useRateReviewHelpfulness } from "@/features/materials/hooks/useRateReviewHelpfulness";

const ReviewCommentActions = ({
  variant,
  id,
  readOnly = false,
  helpfulCount,
  notHelpfulCount,
}: {
  variant: "small" | "large";
  id: string;
  readOnly?: boolean;
  helpfulCount?: number;
  notHelpfulCount?: number;
}) => {
  const variants = {
    small: "text-xs",
    large: "sm:text-sm text-xs",
  };

  const styles = variants[variant];
  const { rateHelpfulness, isPending, pendingValue } =
    useRateReviewHelpfulness(id);

  return (
    <div className={`flex flex-nowrap items-center ${variant === "small" ? "gap-4" : "gap-4 sm:gap-6"}`}>
      <button
        type="button"
        onClick={() => { if (!readOnly) rateHelpfulness(true); }}
        aria-disabled={readOnly}
        title={readOnly ? "Helpfulness voting is not available for this review type." : undefined}
        disabled={isPending}
        aria-busy={isPending && pendingValue === true}
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[#25C269] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="text-xl">
          <HandIcon />
        </span>
        <span className={`${styles}`}>Helpful{helpfulCount !== undefined ? ` (${helpfulCount})` : ""}</span>
      </button>
      <button
        type="button"
        onClick={() => { if (!readOnly) rateHelpfulness(false); }}
        aria-disabled={readOnly}
        title={readOnly ? "Helpfulness voting is not available for this review type." : undefined}
        disabled={isPending}
        aria-busy={isPending && pendingValue === false}
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[#FF5D7A] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="text-xl rotate-180">
          <HandIcon />
        </span>
        <span className={`${styles}`}>Not Helpful{notHelpfulCount !== undefined ? ` (${notHelpfulCount})` : ""}</span>
      </button>
    </div>
  );
};

export default ReviewCommentActions;
