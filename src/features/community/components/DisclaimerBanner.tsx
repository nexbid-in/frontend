import type { FC } from "react";

interface DisclaimerBannerProps {
    disclaimer: string;
}

export const DisclaimerBanner: FC<DisclaimerBannerProps> = ({ disclaimer }) => {
    return (
        <div
            role="note"
            className="px-4 sm:px-6 py-1.5 bg-dash-panel-2/45 border-b border-dash-border/70 flex items-center gap-2 text-[11px] text-dash-text-muted shrink-0"
        >
            <svg
                className="w-3.5 h-3.5 text-dash-text-muted/80 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth="2"
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z"
                />
            </svg>
            <p className="truncate leading-snug" title={disclaimer}>
                {disclaimer}
            </p>
        </div>
    );
};
