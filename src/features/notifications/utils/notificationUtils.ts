import { APP_ROUTES } from "@/constants/routes";
import { formatRelativeTime } from "@/utils";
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

export { formatRelativeTime };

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
        case "TICKET_CREATED":
        case "TICKET_REPLIED":
        case "TICKET_STATUS_CHANGED":
            return "Support";
        case "COMMUNITY_MENTION":
            return "Community";
        default:
            return notification.isGlobal ? "Announcement" : "Update";
    }
}

export interface NotificationTarget {
    path: string;
    symbol?: string;
    openInNewTab?: boolean;
}

export function resolveNotificationTarget(
    notification: NotificationItem
): NotificationTarget | null {
    const meta = notification.metadata ?? {};
    const symbol = typeof meta.symbol === "string" ? meta.symbol : undefined;
    const orderId = typeof meta.orderId === "string" ? meta.orderId : undefined;
    const paymentOrderId =
        typeof meta.paymentOrderId === "string" ? meta.paymentOrderId : undefined;
    const ticketId = typeof meta.ticketId === "string" ? meta.ticketId : undefined;
    const channelId = typeof meta.channelId === "string" ? meta.channelId : undefined;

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
        case "TICKET_CREATED":
        case "TICKET_REPLIED":
        case "TICKET_STATUS_CHANGED":
            return {
                path: ticketId
                    ? `${APP_ROUTES.USER.PROFILE_TICKETS}?ticketId=${encodeURIComponent(ticketId)}`
                    : APP_ROUTES.USER.PROFILE_TICKETS,
            };
        case "COMMUNITY_MENTION":
            return {
                path: channelId
                    ? `${APP_ROUTES.USER.COMMUNITY}?channelId=${encodeURIComponent(channelId)}`
                    : APP_ROUTES.USER.COMMUNITY,
                openInNewTab: true,
            };
        case "SYSTEM_ANNOUNCEMENT":
        default:
            if (ticketId) {
                return {
                    path: `${APP_ROUTES.USER.PROFILE_TICKETS}?ticketId=${encodeURIComponent(ticketId)}`,
                };
            }
            if (orderId) return { path: APP_ROUTES.USER.ORDERS };
            if (paymentOrderId) return { path: APP_ROUTES.USER.FUNDS };
            if (symbol) return { path: APP_ROUTES.USER.WATCHLIST, symbol };
            return null;
    }
}
