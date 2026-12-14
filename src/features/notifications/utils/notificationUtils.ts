import { APP_ROUTES } from "@/constants/routes";
import type { NotificationItem, NotificationSeverity } from "../types";

const ORDER_TOAST_SUPPRESSION_TTL_MS = 10_000;
const recentOrderToasts = new Map<string, number>();

/**
 * Records an order ID whose immediate execution/placement toast was already shown
 * so a fast-following WebSocket ORDER_EXECUTED event does not duplicate the toast.
 */
export function markOrderToastShown(orderId: string | undefined | null): void {
    if (!orderId) return;
    const now = Date.now();
    recentOrderToasts.set(orderId, now + ORDER_TOAST_SUPPRESSION_TTL_MS);

    for (const [id, expiresAt] of recentOrderToasts.entries()) {
        if (expiresAt <= now) {
            recentOrderToasts.delete(id);
        }
    }
}

export function wasOrderToastRecentlyShown(orderId: string | undefined | null): boolean {
    if (!orderId) return false;
    const expiresAt = recentOrderToasts.get(orderId);
    if (!expiresAt) return false;

    if (expiresAt <= Date.now()) {
        recentOrderToasts.delete(orderId);
        return false;
    }

    recentOrderToasts.delete(orderId);
    return true;
}

export function mapSeverityToToastType(
    severity: NotificationSeverity
): "success" | "info" | "warning" | "error" {
    switch (severity) {
        case "SUCCESS":
            return "success";
        case "WARNING":
            return "warning";
        case "CRITICAL":
            return "error";
        case "INFO":
        default:
            return "info";
    }
}

export function formatRelativeTime(isoDate: string): string {
    const date = new Date(isoDate);
    const timestamp = date.getTime();
    if (Number.isNaN(timestamp)) return "";

    const diffSeconds = Math.floor((Date.now() - timestamp) / 1000);
    if (diffSeconds < 45) return "Just now";
    if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
    if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
    if (diffSeconds < 604800) return `${Math.floor(diffSeconds / 86400)}d ago`;

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
    });
}

export type NotificationDateGroup = "Today" | "Yesterday" | "Earlier";

export function groupNotificationsByDate(
    items: NotificationItem[]
): Array<{ label: NotificationDateGroup; items: NotificationItem[] }> {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 86_400_000;

    const groups: Record<NotificationDateGroup, NotificationItem[]> = {
        Today: [],
        Yesterday: [],
        Earlier: [],
    };

    for (const item of items) {
        const ts = new Date(item.createdAt).getTime();
        if (Number.isNaN(ts) || ts < startOfYesterday) {
            groups.Earlier.push(item);
        } else if (ts >= startOfToday) {
            groups.Today.push(item);
        } else {
            groups.Yesterday.push(item);
        }
    }

    return (["Today", "Yesterday", "Earlier"] as const)
        .filter((label) => groups[label].length > 0)
        .map((label) => ({ label, items: groups[label] }));
}

export function getNotificationCategoryLabel(notification: NotificationItem): string {
    switch (notification.type) {
        case "SYSTEM_ANNOUNCEMENT":
            return "Announcement";
        case "INSTRUMENT_LISTED":
        case "INSTRUMENT_STATUS_CHANGED":
            return "Market";
        case "ORDER_EXECUTED":
        case "ORDER_REJECTED":
        case "ORDER_CANCELLED":
        case "AMO_DISPATCHED":
        case "AUTO_SQUARE_OFF":
        case "EOD_ORDER_EXPIRED":
            return "Orders";
        case "PAYMENT_SUCCESS":
        case "PAYMENT_FAILED":
        case "WALLET_STATUS_CHANGED":
            return "Wallet";
        case "ACCOUNT_STATUS_CHANGED":
            return "Account";
        default:
            return notification.isGlobal ? "Announcement" : "Update";
    }
}

export interface NotificationTarget {
    path: string;
    symbol?: string;
}

export function resolveNotificationTarget(
    notification: NotificationItem
): NotificationTarget | null {
    const meta = notification.metadata ?? {};
    const symbol = typeof meta.symbol === "string" ? meta.symbol : undefined;
    const orderId = typeof meta.orderId === "string" ? meta.orderId : undefined;
    const paymentOrderId =
        typeof meta.paymentOrderId === "string" ? meta.paymentOrderId : undefined;

    switch (notification.type) {
        case "INSTRUMENT_LISTED":
        case "INSTRUMENT_STATUS_CHANGED":
            return { path: APP_ROUTES.USER.WATCHLIST, symbol };
        case "AUTO_SQUARE_OFF":
            return { path: APP_ROUTES.USER.PORTFOLIO };
        case "ORDER_EXECUTED":
        case "ORDER_REJECTED":
        case "ORDER_CANCELLED":
        case "AMO_DISPATCHED":
        case "EOD_ORDER_EXPIRED":
            return { path: APP_ROUTES.USER.ORDERS };
        case "PAYMENT_SUCCESS":
        case "PAYMENT_FAILED":
        case "WALLET_STATUS_CHANGED":
            return { path: APP_ROUTES.USER.FUNDS };
        case "ACCOUNT_STATUS_CHANGED":
            return { path: APP_ROUTES.USER.PROFILE };
        case "SYSTEM_ANNOUNCEMENT":
        default:
            if (orderId) return { path: APP_ROUTES.USER.ORDERS };
            if (paymentOrderId) return { path: APP_ROUTES.USER.FUNDS };
            if (symbol) return { path: APP_ROUTES.USER.WATCHLIST, symbol };
            return null;
    }
}
