import type {
    TicketCategory,
    TicketPriority,
    TicketReplyNextStatus,
    TicketStatus,
} from "../types";

export const TICKET_CATEGORIES: Array<{
    value: TicketCategory;
    label: string;
    shortLabel: string;
    description: string;
    derivedPriority: TicketPriority;
}> = [
    {
        value: "PAYMENTS_AND_WALLET",
        label: "Payments & Wallet",
        shortLabel: "Payments",
        description: "Top-ups, Razorpay credits, margin balance, or statement issues",
        derivedPriority: "HIGH",
    },
    {
        value: "ORDERS_AND_TRADING",
        label: "Orders & Trading",
        shortLabel: "Orders",
        description: "Order execution, rejections, AMO dispatch, or matching issues",
        derivedPriority: "MEDIUM",
    },
    {
        value: "PORTFOLIO_AND_CHARGES",
        label: "Portfolio & Charges",
        shortLabel: "Portfolio",
        description: "Holdings, P&L calculations, brokerage, or auto square-off",
        derivedPriority: "MEDIUM",
    },
    {
        value: "ACCOUNT_AND_SECURITY",
        label: "Account & Security",
        shortLabel: "Account",
        description: "Profile, password, login access, or account status inquiries",
        derivedPriority: "HIGH",
    },
    {
        value: "BUG_OR_GENERAL",
        label: "Bug or General Query",
        shortLabel: "General",
        description: "UI bugs, feature feedback, or general platform questions",
        derivedPriority: "LOW",
    },
];

export const TICKET_CATEGORY_PRIORITY_MAP: Record<TicketCategory, TicketPriority> =
    TICKET_CATEGORIES.reduce(
        (acc, item) => {
            acc[item.value] = item.derivedPriority;
            return acc;
        },
        {} as Record<TicketCategory, TicketPriority>
    );

export const TICKET_CATEGORY_MAP: Record<
    TicketCategory,
    { label: string; shortLabel: string }
> = TICKET_CATEGORIES.reduce(
    (acc, item) => {
        acc[item.value] = { label: item.label, shortLabel: item.shortLabel };
        return acc;
    },
    {} as Record<TicketCategory, { label: string; shortLabel: string }>
);

export const TICKET_PRIORITIES: Array<{
    value: TicketPriority;
    label: string;
    dashClass: string;
    adminClass: string;
    dotClass: string;
}> = [
    {
        value: "LOW",
        label: "Low",
        dashClass: "bg-zinc-500/12 text-zinc-400 border-zinc-500/25",
        adminClass: "bg-muted text-text-secondary border-border-muted",
        dotClass: "bg-zinc-400",
    },
    {
        value: "MEDIUM",
        label: "Medium",
        dashClass: "bg-amber-500/12 text-amber-400 border-amber-500/25",
        adminClass: "bg-amber-500/10 text-amber-400 border-amber-500/20",
        dotClass: "bg-amber-400",
    },
    {
        value: "HIGH",
        label: "High",
        dashClass: "bg-rose-500/12 text-rose-400 border-rose-500/25",
        adminClass: "bg-red/10 text-red border-red/20",
        dotClass: "bg-rose-400",
    },
];

export const TICKET_PRIORITY_MAP: Record<
    TicketPriority,
    (typeof TICKET_PRIORITIES)[number]
> = TICKET_PRIORITIES.reduce(
    (acc, item) => {
        acc[item.value] = item;
        return acc;
    },
    {} as Record<TicketPriority, (typeof TICKET_PRIORITIES)[number]>
);

export const TICKET_STATUSES: Array<{
    value: TicketStatus;
    userLabel: string;
    adminLabel: string;
    dashClass: string;
    adminClass: string;
    dotClass: string;
    pulseDot?: boolean;
}> = [
    {
        value: "OPEN",
        userLabel: "Open",
        adminLabel: "Open",
        dashClass: "bg-blue-500/12 text-blue-400 border-blue-500/25",
        adminClass: "bg-blue-500/10 text-blue-400 border-blue-500/20",
        dotClass: "bg-blue-400",
        pulseDot: true,
    },
    {
        value: "IN_PROGRESS",
        userLabel: "In Progress",
        adminLabel: "In Progress",
        dashClass: "bg-indigo-500/12 text-indigo-400 border-indigo-500/25",
        adminClass: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
        dotClass: "bg-indigo-400",
    },
    {
        value: "WAITING_ON_USER",
        userLabel: "Waiting on You",
        adminLabel: "Waiting on User",
        dashClass: "bg-amber-500/12 text-amber-400 border-amber-500/30",
        adminClass: "bg-amber-500/10 text-amber-400 border-amber-500/20",
        dotClass: "bg-amber-400",
        pulseDot: true,
    },
    {
        value: "RESOLVED",
        userLabel: "Resolved",
        adminLabel: "Resolved",
        dashClass: "bg-emerald-500/12 text-emerald-400 border-emerald-500/30",
        adminClass: "bg-green/10 text-green border-green/20",
        dotClass: "bg-emerald-400",
    },
    {
        value: "CLOSED",
        userLabel: "Closed",
        adminLabel: "Closed",
        dashClass: "bg-zinc-500/12 text-zinc-400 border-zinc-500/25",
        adminClass: "bg-muted text-text-secondary border-border-muted",
        dotClass: "bg-zinc-400",
    },
];

export const TICKET_STATUS_MAP: Record<
    TicketStatus,
    (typeof TICKET_STATUSES)[number]
> = TICKET_STATUSES.reduce(
    (acc, item) => {
        acc[item.value] = item;
        return acc;
    },
    {} as Record<TicketStatus, (typeof TICKET_STATUSES)[number]>
);

export const ADMIN_REPLY_NEXT_STATUS_OPTIONS: Array<{
    value: TicketReplyNextStatus;
    label: string;
}> = [
    { value: "IN_PROGRESS", label: "Keep / Set In Progress" },
    { value: "WAITING_ON_USER", label: "Waiting on User" },
    { value: "RESOLVED", label: "Mark Resolved" },
];

export const ADMIN_STATUS_CHANGE_OPTIONS: Array<{
    value: TicketStatus;
    label: string;
}> = [
    { value: "IN_PROGRESS", label: "In Progress" },
    { value: "WAITING_ON_USER", label: "Waiting on User" },
    { value: "RESOLVED", label: "Resolved" },
    { value: "CLOSED", label: "Closed" },
];

export const MAX_TICKET_ATTACHMENTS = 3;
export const MAX_TICKET_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const VALID_TICKET_IMAGE_TYPES = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
];
