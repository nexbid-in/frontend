import type { FC, ReactNode } from "react";

export interface RadioPillOptionProps {
    label: string;
    sublabel?: string;
    selected: boolean;
    onSelect: () => void;
    disabled?: boolean;
    accentBorderClassName?: string;
    accentBgClassName?: string;
    badge?: ReactNode;
    className?: string;
}

/**
 * Circular custom radio option label used for product/order-type selectors.
 */
export const RadioPillOption: FC<RadioPillOptionProps> = ({
    label,
    sublabel,
    selected,
    onSelect,
    disabled = false,
    accentBorderClassName = "border-primary-green",
    accentBgClassName = "bg-primary-green",
    badge,
    className = "",
}) => {
    return (
        <label
            onClick={() => {
                if (!disabled) onSelect();
            }}
            className={`inline-flex items-center gap-2 cursor-pointer select-none ${
                disabled ? "opacity-50 cursor-not-allowed" : ""
            } ${className}`}
        >
            <span
                className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-all ${
                    selected ? `${accentBorderClassName} bg-transparent` : "border-dash-border"
                }`}
            >
                {selected && <span className={`w-1.5 h-1.5 rounded-full ${accentBgClassName}`} />}
            </span>
            <span
                className={`text-xs font-semibold ${
                    selected ? "text-dash-text" : "text-dash-text-muted"
                }`}
            >
                {label}
                {sublabel && (
                    <>
                        {" "}
                        <span className="text-[11px] font-normal text-dash-text-muted">
                            {sublabel}
                        </span>
                    </>
                )}
            </span>
            {badge}
        </label>
    );
};
