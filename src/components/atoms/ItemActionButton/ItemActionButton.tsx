import { ReactNode } from "react";

const defaultIcon = (
  <svg
    width="14"
    height="14"
    viewBox="0 0 14 14"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M6.99935 3.5V8.16667L8.74935 6.41667L10.4993 8.16667V3.5M11.666 11.6667C11.9754 11.6667 12.2722 11.5438 12.491 11.325C12.7098 11.1062 12.8327 10.8094 12.8327 10.5V4.66667C12.8327 4.35725 12.7098 4.0605 12.491 3.84171C12.2722 3.62292 11.9754 3.5 11.666 3.5H7.05768C6.86257 3.50191 6.67008 3.45486 6.49786 3.36314C6.32563 3.27142 6.17916 3.13797 6.07185 2.975L5.59935 2.275C5.49312 2.11369 5.3485 1.98128 5.17847 1.88965C5.00845 1.79802 4.81833 1.75003 4.62518 1.75H2.33268C2.02326 1.75 1.72652 1.87292 1.50772 2.09171C1.28893 2.3105 1.16602 2.60725 1.16602 2.91667V10.5C1.16602 10.8094 1.28893 11.1062 1.50772 11.325C1.72652 11.5438 2.02326 11.6667 2.33268 11.6667H11.666Z"
      stroke="currentColor"
      strokeWidth="1.17"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ItemActionButton = ({
  title,
  icon = defaultIcon,
  onClick,
  className = "text-[#737774]",
  disabled = false,
  tooltip,
}: {
  title: string;
  icon?: ReactNode;
  className?: string;
  onClick: () => void;
  disabled?: boolean;
  tooltip?: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={tooltip}
    className={`flex h-7 items-center gap-1 rounded-[6.75px] bg-[#F6F7F9] px-[8.75px] text-[10px] font-medium disabled:cursor-not-allowed disabled:opacity-50 sm:text-xs ${className}`}
  >
    {icon && <span className="shrink-0">{icon}</span>}
    <span className="whitespace-nowrap">{title}</span>
  </button>
);

export default ItemActionButton;
