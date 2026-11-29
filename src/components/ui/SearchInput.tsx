import { forwardRef, type InputHTMLAttributes } from "react";

export type SearchInputVariant = "dash" | "admin" | "ghost";
export type SearchInputSize = "sm" | "md";

/**
 * Controlled search input with optional clear button and theme variants (`dash`, `admin`, `ghost`).
 */
export interface SearchInputProps
    extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "size"> {
    value: string;
    onChange: (value: string) => void;
    onClear?: () => void;
    showClearButton?: boolean;
    clearAriaLabel?: string;
    variant?: SearchInputVariant;
    inputSize?: SearchInputSize;
    containerClassName?: string;
    iconClassName?: string;
}

const INPUT_VARIANT_CLASSES: Record<SearchInputVariant, string> = {
    dash: "w-full bg-dash-panel-2 border border-dash-border rounded-md text-dash-text placeholder:text-dash-text-muted focus:outline-none focus:border-primary-green transition-colors",
    admin: "w-full bg-panel-2 border border-border-muted rounded-lg text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:border-primary-green transition-colors",
    ghost: "w-full bg-transparent text-dash-text placeholder:text-dash-text-muted/60 focus:outline-none font-medium",
};

const ICON_VARIANT_CLASSES: Record<SearchInputVariant, string> = {
    dash: "text-dash-text-muted",
    admin: "text-text-secondary",
    ghost: "text-dash-text-muted",
};

const CLEAR_VARIANT_CLASSES: Record<SearchInputVariant, string> = {
    dash: "text-dash-text-muted hover:text-dash-text",
    admin: "text-text-secondary hover:text-text-primary",
    ghost: "text-dash-text-muted hover:text-dash-text hover:bg-dash-card p-1 rounded-md",
};

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
    (
        {
            value,
            onChange,
            onClear,
            showClearButton = true,
            clearAriaLabel = "Clear search",
            variant = "dash",
            inputSize = "md",
            containerClassName = "",
            iconClassName = "",
            className = "",
            type = "text",
            ...props
        },
        ref
    ) => {
        const handleClear = () => {
            if (onClear) {
                onClear();
            } else {
                onChange("");
            }
        };

        const isGhost = variant === "ghost";
        const paddingClass = isGhost
            ? "pl-8 pr-8 text-sm md:text-base"
            : inputSize === "sm"
            ? "pl-8 pr-7 py-1.5 text-xs"
            : "pl-9 pr-8 py-2 text-xs";

        const defaultIconSize = isGhost
            ? "w-5 h-5 left-0"
            : inputSize === "sm"
            ? "w-3.5 h-3.5 left-2.5"
            : "w-4 h-4 left-3";

        const clearIconPos = isGhost ? "right-0" : "right-2.5";

        return (
            <div className={`relative flex items-center ${containerClassName}`}>
                <svg
                    className={`absolute top-1/2 -translate-y-1/2 pointer-events-none shrink-0 ${defaultIconSize} ${ICON_VARIANT_CLASSES[variant]} ${iconClassName}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth="2"
                    aria-hidden="true"
                >
                    <circle cx="11" cy="11" r="8" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.3-4.3" />
                </svg>

                <input
                    ref={ref}
                    type={type}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={`${INPUT_VARIANT_CLASSES[variant]} ${paddingClass} ${className}`}
                    {...props}
                />

                {showClearButton && value.length > 0 && (
                    <button
                        type="button"
                        onClick={handleClear}
                        className={`absolute top-1/2 -translate-y-1/2 transition-colors cursor-pointer shrink-0 p-0.5 ${clearIconPos} ${CLEAR_VARIANT_CLASSES[variant]}`}
                        title={clearAriaLabel}
                        aria-label={clearAriaLabel}
                    >
                        <svg
                            className={isGhost ? "w-4 h-4" : "w-3.5 h-3.5"}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="2"
                        >
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                )}
            </div>
        );
    }
);

SearchInput.displayName = "SearchInput";
