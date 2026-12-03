import type { FC, ReactNode } from "react";

export type OrderSideVariant = "solid-border" | "admin" | "subtle";
export type OrderStatusBadgeVariant = "dash" | "admin";

export interface SideBadgeProps {
    side: "BUY" | "SELL" | "LONG" | "SHORT" | string;
    variant?: OrderSideVariant;
    className?: string;
}

const SIDE_VARIANT_STYLES: Record<OrderSideVariant, { positive: string; negative: string }> = {
    "solid-border": {
        positive: "px-2 py-0.5 rounded text-[10px] font-bold tracking-wider inline-block bg-[#00873e]/15 text-[#00873e] border border-[#00873e]/30",
        negative: "px-2 py-0.5 rounded text-[10px] font-bold tracking-wider inline-block bg-[#c83200]/15 text-[#c83200] border border-[#c83200]/30",
    },
    admin: {
        positive: "px-1.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-green/10 text-green",
        negative: "px-1.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-red/10 text-red",
    },
    subtle: {
        positive: "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase border bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
        negative: "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase border bg-rose-500/10 text-rose-400 border-rose-500/20",
    },
};

export const SideBadge: FC<SideBadgeProps> = ({
    side,
    variant = "solid-border",
    className = "",
}) => {
    const normalized = side.toUpperCase();
    const isPositive = normalized === "BUY" || normalized === "LONG";
    const styles = SIDE_VARIANT_STYLES[variant];

    return (
        <span className={`${isPositive ? styles.positive : styles.negative} ${className}`}>
            {side}
        </span>
    );
};

export interface StatusBadgeProps {
    status: string;
    variant?: OrderStatusBadgeVariant;
    isAmo?: boolean;
    showDot?: boolean;
    bordered?: boolean;
    label?: ReactNode;
    title?: string;
    className?: string;
}

interface StatusStyleEntry {
    pillClass: string;
    dotClass?: string;
    pulseDot?: boolean;
}

const DASH_STATUS_STYLES: Record<string, StatusStyleEntry> = {
    EXECUTED: {
        pillClass: "px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30",
    },
    SUCCESS: {
        pillClass: "px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30",
    },
    PENDING: {
        pillClass: "px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/30",
    },
    PENDING_AMO: {
        pillClass: "px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 cursor-help",
    },
    CANCELLED: {
        pillClass: "px-2 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-500/15 text-zinc-400 border border-zinc-500/30",
    },
    REJECTED: {
        pillClass: "px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-500 border border-rose-500/30",
    },
    FAILED: {
        pillClass: "px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-500 border border-rose-500/30",
    },
};

const ADMIN_STATUS_STYLES: Record<string, StatusStyleEntry> = {
    EXECUTED: {
        pillClass: "bg-green/10 text-green border-green/20",
        dotClass: "bg-green",
    },
    SUCCESS: {
        pillClass: "bg-green/10 text-green border-green/20",
        dotClass: "bg-green",
    },
    ACTIVE: {
        pillClass: "bg-green/10 text-green border-green/20",
        dotClass: "bg-green",
    },
    PENDING: {
        pillClass: "bg-amber-500/10 text-amber-400 border-amber-500/20",
        dotClass: "bg-amber-400",
        pulseDot: true,
    },
    FROZEN: {
        pillClass: "bg-amber-500/10 text-amber-400 border-amber-500/20",
        dotClass: "bg-amber-400",
    },
    CANCELLED: {
        pillClass: "bg-muted text-text-secondary border-border-muted",
        dotClass: "bg-text-secondary",
    },
    REJECTED: {
        pillClass: "bg-red/10 text-red border-red/20",
        dotClass: "bg-red",
    },
    FAILED: {
        pillClass: "bg-red/10 text-red border-red/20",
        dotClass: "bg-red",
    },
    SUSPENDED: {
        pillClass: "bg-red/10 text-red border-red/20",
        dotClass: "bg-red",
    },
    BLOCKED: {
        pillClass: "bg-red/10 text-red border-red/20",
        dotClass: "bg-red",
    },
};

export const StatusBadge: FC<StatusBadgeProps> = ({
    status,
    variant = "dash",
    isAmo = false,
    showDot,
    bordered = false,
    label,
    title,
    className = "",
}) => {
    const normalized = status.toUpperCase();

    if (variant === "admin") {
        const entry = ADMIN_STATUS_STYLES[normalized] ?? ADMIN_STATUS_STYLES.CANCELLED;
        const displayDot = showDot ?? true;
        const sizeClass = bordered
            ? "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border"
            : "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold";
        const pillClasses = bordered
            ? entry.pillClass
            : entry.pillClass.replace(/\bborder-\S+/g, "").trim();

        return (
            <span className={`${sizeClass} ${pillClasses} ${className}`} title={title}>
                {displayDot && (
                    <span
                        className={`w-1.5 h-1.5 rounded-full ${entry.dotClass ?? "bg-text-secondary"} ${
                            entry.pulseDot ? "animate-pulse" : ""
                        }`}
                    />
                )}
                {label ?? status}
            </span>
        );
    }

    const key = normalized === "PENDING" && isAmo ? "PENDING_AMO" : normalized;
    const entry = DASH_STATUS_STYLES[key] ?? DASH_STATUS_STYLES.CANCELLED;
    const defaultLabel = key === "PENDING_AMO" ? "PENDING (AMO)" : status;

    return (
        <span className={`${entry.pillClass} ${className}`} title={title}>
            {label ?? defaultLabel}
        </span>
    );
};
