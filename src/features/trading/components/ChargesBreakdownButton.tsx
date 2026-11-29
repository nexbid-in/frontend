import type { FC } from "react";

export interface ChargesBreakdownButtonProps {
    onClick: () => void;
    title?: string;
    iconClassName?: string;
}

/**
 * Compact layer-stack icon button that opens the tax & regulatory charges breakdown modal.
 */
export const ChargesBreakdownButton: FC<ChargesBreakdownButtonProps> = ({
    onClick,
    title = "View charges breakdown",
    iconClassName = "w-4 h-4",
}) => {
    return (
        <button
            type="button"
            onClick={onClick}
            className="text-primary-green hover:text-emerald-400 p-0.5 rounded hover:bg-primary-green/10 transition-colors cursor-pointer inline-flex items-center justify-center"
            title={title}
            aria-label={title}
        >
            <svg
                className={`${iconClassName} text-primary-green`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
            </svg>
        </button>
    );
};
