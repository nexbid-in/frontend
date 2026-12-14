import type { FC } from "react";
import {
    TICKET_CATEGORY_MAP,
    TICKET_PRIORITY_MAP,
    TICKET_STATUS_MAP,
} from "../constants/ticketMeta";
import type { TicketCategory, TicketPriority, TicketStatus } from "../types";

export type TicketBadgeVariant = "dash" | "admin";

export const TicketStatusBadge: FC<{
    status: TicketStatus;
    variant?: TicketBadgeVariant;
    className?: string;
}> = ({ status, variant = "dash", className = "" }) => {
    const meta = TICKET_STATUS_MAP[status];
    const isAdmin = variant === "admin";
    const styleClass = isAdmin ? meta.adminClass : meta.dashClass;
    const label = isAdmin ? meta.adminLabel : meta.userLabel;

    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${styleClass} ${className}`}
        >
            <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotClass} ${
                    meta.pulseDot ? "animate-pulse" : ""
                }`}
            />
            {label}
        </span>
    );
};

export const TicketPriorityBadge: FC<{
    priority: TicketPriority;
    variant?: TicketBadgeVariant;
    className?: string;
}> = ({ priority, variant = "dash", className = "" }) => {
    const meta = TICKET_PRIORITY_MAP[priority];
    const styleClass = variant === "admin" ? meta.adminClass : meta.dashClass;

    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap ${styleClass} ${className}`}
        >
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotClass}`} />
            {meta.label}
        </span>
    );
};

export const TicketCategoryChip: FC<{
    category: TicketCategory;
    variant?: TicketBadgeVariant;
    compact?: boolean;
    className?: string;
}> = ({ category, variant = "dash", compact = false, className = "" }) => {
    const meta = TICKET_CATEGORY_MAP[category];
    const baseClass =
        variant === "admin"
            ? "bg-panel-2 text-text-secondary border-border-muted"
            : "bg-dash-panel-2 text-dash-text-muted border-dash-border";

    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap ${baseClass} ${className}`}
        >
            {compact ? meta?.shortLabel ?? category : meta?.label ?? category}
        </span>
    );
};
