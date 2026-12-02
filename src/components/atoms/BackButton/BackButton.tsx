"use client";

import { useRouter } from "next/navigation";

export default function BackButton({
  href,
  onClose,
  isDashboard,
}: {
  /** Fallback destination when this tab has no previous history entry. */
  href?: string;
  onClose?: () => void;
  isDashboard?: boolean;
}) {
  const router = useRouter();

  const goBack = () => {
    if (onClose !== undefined) {
      onClose();
      return;
    }
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.replace(href || (isDashboard ? "/dashboard/overview" : "/"));
  };

  return (
    <button
      type="button"
      onClick={goBack}
      className={`cursor-pointer flex items-center gap-2 hover:shadow transition-all duration-300 h-8.5 px-2 rounded-[10px] text-[#737774] text-sm ${isDashboard ? "bg-white" : "bg-[#F6F7F9]"}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth={1.5}
        stroke="currentColor"
        className="w-[1em] h-[1em]"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15.75 19.5 8.25 12l7.5-7.5"
        />
      </svg>

      <span>Back</span>
    </button>
  );
}
