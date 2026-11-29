import type { FC, ReactNode } from "react";

export type SummaryStatCardVariant =
    | "dash-tile"
    | "dash-compact"
    | "dash-inline"
    | "admin-kpi";

export interface SummaryStatCardProps {
    label: string;
    value: ReactNode;
    variant?: SummaryStatCardVariant;
    valueClassName?: string;
    suffix?: ReactNode;
    subtitle?: string;
    badgeLabel?: ReactNode;
    badgeClassName?: string;
    action?: ReactNode;
    title?: string;
    className?: string;
}

/**
 * Reusable metric/summary stat card shared across portfolio, funds, P&L, and admin dashboards.
 */
export const SummaryStatCard: FC<SummaryStatCardProps> = ({
    label,
    value,
    variant = "dash-tile",
    valueClassName = "",
    suffix,
    subtitle,
    badgeLabel,
    badgeClassName = "bg-panel-2 text-text-secondary border border-border-muted",
    action,
    title,
    className = "",
}) => {
    if (variant === "admin-kpi") {
        return (
            <article
                className={`rounded-xl border border-border-muted bg-card p-4 hover:border-border-muted/80 transition-colors flex flex-col justify-between ${className}`}
                title={title}
            >
                <div className="flex items-center justify-between text-text-secondary">
                    <span className="text-xs font-medium">{label}</span>
                    {badgeLabel && (
                        <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium ${badgeClassName}`}
                        >
                            {badgeLabel}
                        </span>
                    )}
                </div>
                <p className={`text-xl font-bold mt-2 ${valueClassName || "text-text-primary"}`}>
                    {value}
                </p>
                {subtitle && <p className="text-[11px] text-text-secondary mt-0.5">{subtitle}</p>}
            </article>
        );
    }

    if (variant === "dash-compact") {
        return (
            <div
                className={`flex items-center justify-between text-xs bg-dash-card/70 border border-dash-border/60 rounded-lg px-4 py-2.5 ${className}`}
                title={title}
            >
                <span className="text-dash-text-muted">{label}</span>
                <span className={`font-mono font-semibold ${valueClassName || "text-dash-text"}`}>
                    {value}
                    {suffix}
                </span>
            </div>
        );
    }

    if (variant === "dash-inline") {
        return (
            <div className={`flex flex-col ${className}`}>
                <span className="text-xs sm:text-[13px] font-normal text-dash-text-muted mb-1 select-none">
                    {label}
                </span>
                <div className="flex items-center gap-2">
                    <span
                        className={`text-2xl sm:text-[28px] font-medium tracking-normal font-sans transition-colors ${
                            title ? "cursor-help" : ""
                        } ${valueClassName || "text-dash-text"}`}
                        title={title}
                    >
                        {value}
                    </span>
                    {action}
                </div>
            </div>
        );
    }

    return (
        <div
            className={`p-3 bg-dash-panel-2 border border-dash-border rounded-lg ${className}`}
            title={title}
        >
            <span className="text-[11px] text-dash-text-muted block">{label}</span>
            <span
                className={`text-sm md:text-base font-bold font-mono mt-1 block ${
                    valueClassName || "text-dash-text"
                }`}
            >
                {value}
                {suffix}
            </span>
        </div>
    );
};
