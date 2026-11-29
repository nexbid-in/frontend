import type { ButtonHTMLAttributes, FC } from "react";

export type RefreshButtonVariant = "dash" | "admin" | "ghost";

export interface RefreshButtonProps
    extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
    isRefreshing?: boolean;
    label?: string;
    hideLabelOnMobile?: boolean;
    variant?: RefreshButtonVariant;
    compact?: boolean;
    iconClassName?: string;
}

const VARIANT_CLASSES: Record<RefreshButtonVariant, string> = {
    dash: "border border-dash-border text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2",
    admin: "border border-border-muted bg-panel-2 text-text-secondary hover:text-text-primary",
    ghost: "text-dash-text-muted hover:text-dash-text gap-1.5 text-xs",
};

/**
 * Standardized refresh action button with spin feedback in brand primary green.
 */
export const RefreshButton: FC<RefreshButtonProps> = ({
    isRefreshing = false,
    label,
    hideLabelOnMobile = false,
    variant = "dash",
    compact,
    disabled,
    className = "",
    iconClassName = "w-3.5 h-3.5",
    type = "button",
    ...props
}) => {
    const isIconOnly = compact ?? !label;
    const paddingClass =
        variant === "ghost"
            ? ""
            : isIconOnly
            ? variant === "dash"
                ? "p-1.5 rounded-md bg-dash-card outline-none focus:outline-none"
                : "p-1.5 rounded-lg"
            : variant === "dash"
            ? "px-3 py-1.5 rounded-md text-xs gap-1.5"
            : "px-3 py-1.5 rounded-lg text-xs font-medium gap-1.5";

    return (
        <button
            type={type}
            disabled={disabled ?? isRefreshing}
            className={`inline-flex items-center transition-colors cursor-pointer disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${paddingClass} ${className}`}
            {...props}
        >
            <svg
                className={`${iconClassName} ${isRefreshing ? "animate-spin text-primary-green" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth="2"
                aria-hidden="true"
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                />
            </svg>
            {label && (
                <span className={hideLabelOnMobile ? "hidden sm:inline" : undefined}>
                    {label}
                </span>
            )}
        </button>
    );
};
