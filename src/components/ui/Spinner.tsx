import type { FC } from "react";

export type SpinnerSize = "xs" | "sm" | "md" | "lg" | "xl";
export type SpinnerVariant = "svg" | "ring";

export interface SpinnerProps {
    size?: SpinnerSize;
    variant?: SpinnerVariant;
    className?: string;
    label?: string;
}

const SIZE_CLASSES: Record<SpinnerSize, string> = {
    xs: "w-3 h-3",
    sm: "w-3.5 h-3.5",
    md: "w-4 h-4",
    lg: "w-6 h-6",
    xl: "w-7 h-7",
};

/**
 * Shared loading spinner primitive supporting inline button SVG arcs and ring overlays.
 */
export const Spinner: FC<SpinnerProps> = ({
    size = "md",
    variant = "svg",
    className = "",
    label,
}) => {
    const sizeClass = SIZE_CLASSES[size];

    if (variant === "ring") {
        return (
            <div
                role={label ? "status" : undefined}
                aria-label={label}
                aria-hidden={label ? undefined : true}
                className={`rounded-full border-2 border-primary-green/20 border-t-primary-green animate-spin shrink-0 ${sizeClass} ${className}`}
            />
        );
    }

    return (
        <svg
            role={label ? "status" : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
            className={`animate-spin shrink-0 ${sizeClass} ${className}`}
            viewBox="0 0 24 24"
            fill="none"
        >
            <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="3.5"
            />
            <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
        </svg>
    );
};
