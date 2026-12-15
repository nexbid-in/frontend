import type { FC } from "react";

interface DisclaimerBannerProps {
    disclaimer: string;
}

export const DisclaimerBanner: FC<DisclaimerBannerProps> = ({ disclaimer }) => {
    return (
        <div
            role="note"
            className="px-4 py-1.5 bg-amber-500/[0.06] border-b border-amber-500/20 flex items-center gap-2 text-[11px] text-dash-text-muted shrink-0"
        >
            <svg
                className="w-3.5 h-3.5 text-amber-400 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth="2"
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
                />
            </svg>
            <p className="truncate leading-snug" title={disclaimer}>
                <span className="font-semibold text-amber-400 mr-1.5">Disclaimer:</span>
                {disclaimer}
            </p>
        </div>
    );
};
