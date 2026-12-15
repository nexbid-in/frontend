import { useCallback, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Spinner } from "@/components/ui";
import { useClickOutside, useEscapeKey } from "@/hooks";
import { useAppSelector } from "@/store/hooks";
import { useNotifications } from "../hooks/useNotifications";
import {
    formatRelativeTime,
    getNotificationCategoryLabel,
    resolveNotificationTarget,
} from "../utils/notificationUtils";
import { NotificationSeverityIcon } from "./NotificationSeverityIcon";
import type { NotificationItem, NotificationSeverity } from "../types";

const SEVERITY_CONTAINER_STYLES: Record<NotificationSeverity, string> = {
    SUCCESS: "bg-emerald-500/15 text-emerald-400",
    WARNING: "bg-amber-500/15 text-amber-400",
    CRITICAL: "bg-rose-500/15 text-rose-400",
    INFO: "bg-blue-500/15 text-blue-400",
};

function getNotificationIcon(item: NotificationItem): ReactNode {
    switch (item.type) {
        case "SYSTEM_ANNOUNCEMENT":
            if (item.severity === "CRITICAL" || item.severity === "WARNING") {
                return <NotificationSeverityIcon severity={item.severity} />;
            }
            return (
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M13.923 3.123a.75.75 0 01.773-.043l.5.25a.75.75 0 01.414.67v12a.75.75 0 01-.414.67l-.5.25a.75.75 0 01-.995-.336l-1.91-3.344H6.5a2.5 2.5 0 01-2.5-2.5v-1.5a2.5 2.5 0 012.5-2.5h5.291l1.91-3.344a.75.75 0 01.222-.273zM5.5 14.5v2a.75.75 0 001.5 0v-2H5.5z" />
                </svg>
            );
        case "PAYMENT_SUCCESS":
        case "PAYMENT_FAILED":
        case "WALLET_STATUS_CHANGED":
            return (
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M2.5 5A2.5 2.5 0 015 2.5h10A2.5 2.5 0 0117.5 5v1.054a2.25 2.25 0 00-1.5-.554H4a2.25 2.25 0 00-1.5.554V5z" />
                    <path
                        fillRule="evenodd"
                        d="M2.5 8.75A2.25 2.25 0 014.75 6.5h10.5A2.25 2.25 0 0117.5 8.75v5.5a2.25 2.25 0 01-2.25 2.25H4.75A2.25 2.25 0 012.5 14.25v-5.5zm10.25 2.5a1 1 0 100 2h1.5a1 1 0 100-2h-1.5z"
                        clipRule="evenodd"
                    />
                </svg>
            );
        case "ORDER_EXECUTED":
        case "ORDER_REJECTED":
        case "ORDER_CANCELLED":
        case "AMO_DISPATCHED":
        case "AUTO_SQUARE_OFF":
        case "EOD_ORDER_EXPIRED":
            if (item.severity === "CRITICAL" || item.severity === "WARNING") {
                return <NotificationSeverityIcon severity={item.severity} />;
            }
            return (
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                    <path
                        fillRule="evenodd"
                        d="M12.577 4.878a.75.75 0 01.919-.53l4.78 1.281a.75.75 0 01.531.919l-1.281 4.78a.75.75 0 01-1.449-.387l.81-3.022a19.407 19.407 0 00-5.594 5.203.75.75 0 01-1.139.093L7 10.06l-4.72 4.72a.75.75 0 01-1.06-1.061l5.25-5.25a.75.75 0 011.06 0l3.074 3.073a20.923 20.923 0 015.545-4.931l-3.042-.815a.75.75 0 01-.53-.919z"
                        clipRule="evenodd"
                    />
                </svg>
            );
        case "INSTRUMENT_LISTED":
        case "INSTRUMENT_STATUS_CHANGED":
            return (
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M15.5 2A1.5 1.5 0 0014 3.5v13a1.5 1.5 0 001.5 1.5h1a1.5 1.5 0 001.5-1.5v-13A1.5 1.5 0 0016.5 2h-1zM9.5 6A1.5 1.5 0 008 7.5v9A1.5 1.5 0 009.5 18h1a1.5 1.5 0 001.5-1.5v-9A1.5 1.5 0 0010.5 6h-1zM3.5 10A1.5 1.5 0 002 11.5v5A1.5 1.5 0 003.5 18h1A1.5 1.5 0 006 16.5v-5A1.5 1.5 0 004.5 10h-1z" />
                </svg>
            );
        case "ACCOUNT_STATUS_CHANGED":
            return (
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                    <path
                        fillRule="evenodd"
                        d="M9.661 2.237a.531.531 0 01.678 0 11.947 11.947 0 007.078 2.749.5.5 0 01.479.425c.069.52.104 1.05.104 1.59 0 5.162-3.26 9.563-7.834 11.256a.48.48 0 01-.332 0C5.26 16.564 2 12.163 2 7c0-.538.035-1.069.104-1.589a.5.5 0 01.48-.425 11.947 11.947 0 007.077-2.75zm.339 4.513a.75.75 0 01.75.75v2.75a.75.75 0 01-1.5 0V7.5a.75.75 0 01.75-.75zm0 6.5a1 1 0 100-2 1 1 0 000 2z"
                        clipRule="evenodd"
                    />
                </svg>
            );
        case "TICKET_CREATED":
        case "TICKET_REPLIED":
        case "TICKET_STATUS_CHANGED":
            return (
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                    <path
                        fillRule="evenodd"
                        d="M10 2c-2.236 0-4.43.18-6.57.524C1.993 2.755 1 4.014 1 5.426v5.148c0 1.413.993 2.67 2.43 2.902 1.168.188 2.352.327 3.55.414.28.02.521.18.642.413l1.713 3.293a.75.75 0 001.33 0l1.713-3.293a.783.783 0 01.642-.413 41.102 41.102 0 003.55-.414c1.437-.231 2.43-1.49 2.43-2.902V5.426c0-1.413-.993-2.67-2.43-2.902A41.289 41.289 0 0010 2zM6.75 6a.75.75 0 000 1.5h6.5a.75.75 0 000-1.5h-6.5zm0 2.5a.75.75 0 000 1.5h3.5a.75.75 0 000-1.5h-3.5z"
                        clipRule="evenodd"
                    />
                </svg>
            );
        case "COMMUNITY_MENTION":
            return (
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                    <path
                        fillRule="evenodd"
                        d="M10 2a8 8 0 104.906 14.32.75.75 0 11.918 1.186A9.5 9.5 0 1119.5 10c0 2.467-1.448 3.75-3.25 3.75-1.158 0-2.094-.675-2.369-1.693A4 4 0 1114 10v.25c0 1.242.728 2 1.75 2 .956 0 2.25-.617 2.25-2.25A8 8 0 0010 2zm0 5.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z"
                        clipRule="evenodd"
                    />
                </svg>
            );
        default:
            return <NotificationSeverityIcon severity={item.severity} />;
    }
}

function NotificationListSkeleton() {
    return (
        <div className="divide-y divide-dash-border/40">
            {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="px-4 py-3.5 flex items-start gap-3 animate-pulse">
                    <div className="w-8 h-8 rounded-full bg-dash-panel-2 shrink-0" />
                    <div className="flex-1 space-y-2">
                        <div className="flex items-center justify-between gap-4">
                            <div className="h-3.5 w-1/2 rounded bg-dash-panel-2" />
                            <div className="h-2.5 w-10 rounded bg-dash-panel-2" />
                        </div>
                        <div className="h-3 w-full rounded bg-dash-panel-2" />
                        <div className="h-3 w-2/3 rounded bg-dash-panel-2" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function NotificationBell() {
    const [isOpen, setIsOpen] = useState(false);
    const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
    const popoverRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const userId = useAppSelector((state) => state.auth.user?.id);

    const {
        notifications,
        unreadCount,
        unreadOnly,
        isLoading,
        isLoadingMore,
        isMarkingAllRead,
        hasMore,
        setUnreadOnly,
        loadMore,
        markAsRead,
        markAllAsRead,
    } = useNotifications();

    const closePopover = useCallback(() => setIsOpen(false), []);
    useClickOutside(popoverRef, isOpen, closePopover);
    useEscapeKey(isOpen, closePopover);

    const handleItemClick = (item: NotificationItem) => {
        if (!item.isRead) {
            void markAsRead(item.id);
        }

        const target = resolveNotificationTarget(item);
        if (target) {
            if (target.symbol && userId) {
                try {
                    localStorage.setItem(`nexbid_last_stock_${userId}`, target.symbol);
                } catch {
                    // Ignore storage quota errors
                }
            }
            closePopover();
            if (target.openInNewTab) {
                window.open(target.path, "_blank", "noopener,noreferrer");
                return;
            }
            navigate(
                target.path,
                target.symbol ? { state: { symbol: target.symbol } } : undefined
            );
            return;
        }

        // Toggle full message expansion for non-navigable announcements
        setExpandedIds((prev) => {
            const next = new Set(prev);
            if (next.has(item.id)) {
                next.delete(item.id);
            } else {
                next.add(item.id);
            }
            return next;
        });
    };

    const badgeText = unreadCount > 99 ? "99+" : String(unreadCount);

    return (
        <div className="relative flex items-center" ref={popoverRef}>
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-expanded={isOpen}
                aria-haspopup="dialog"
                aria-label={
                    unreadCount > 0
                        ? `Notifications (${unreadCount} unread)`
                        : "Notifications"
                }
                title="Notifications"
                className={`relative p-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-center ${
                    isOpen
                        ? "bg-dash-panel-2 text-dash-text"
                        : "text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2"
                }`}
            >
                <svg
                    className="w-[18px] h-[18px]"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>

                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-primary-green text-white text-[10px] font-bold leading-none flex items-center justify-center shadow-sm ring-2 ring-dash-panel">
                        {badgeText}
                    </span>
                )}
            </button>

            {isOpen && (
                <div
                    role="dialog"
                    aria-label="Notification Center"
                    className="absolute right-0 top-full mt-2.5 w-[420px] max-w-[calc(100vw-1.5rem)] bg-dash-panel border border-dash-border rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.45)] z-50 overflow-hidden flex flex-col max-h-[540px] animate-in fade-in zoom-in-95 duration-100"
                >
                    {/* Header */}
                    <div className="px-4 py-3 border-b border-dash-border/80 flex items-center justify-between gap-3 shrink-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-xl bg-primary-green/12 text-primary-green flex items-center justify-center shrink-0">
                                <svg
                                    className="w-4 h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                                </svg>
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-sm font-semibold text-dash-text tracking-tight leading-tight">
                                    Notifications
                                </h3>
                                <p className="text-[11px] text-dash-text-muted mt-0.5 leading-tight">
                                    {unreadCount === 0
                                        ? "No unread notifications"
                                        : unreadCount === 1
                                        ? "1 unread notification"
                                        : `${unreadCount} unread notifications`}
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => void markAllAsRead()}
                            disabled={unreadCount === 0 || isMarkingAllRead}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-primary-green hover:bg-primary-green/10 disabled:text-dash-text-muted/40 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                            <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M18 6L7 17l-5-5" />
                                <path d="m22 10-7.5 7.5L13 16" />
                            </svg>
                            <span>{isMarkingAllRead ? "Marking..." : "Mark all read"}</span>
                        </button>
                    </div>

                    {/* Filter Tabs */}
                    <div className="px-4 border-b border-dash-border/70 flex items-center gap-4 bg-dash-panel-2/25 shrink-0">
                        <button
                            type="button"
                            onClick={() => setUnreadOnly(false)}
                            className={`relative py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                                !unreadOnly
                                    ? "text-dash-text"
                                    : "text-dash-text-muted hover:text-dash-text"
                            }`}
                        >
                            All
                            {!unreadOnly && (
                                <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary-green" />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => setUnreadOnly(true)}
                            className={`relative py-2.5 text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                                unreadOnly
                                    ? "text-dash-text"
                                    : "text-dash-text-muted hover:text-dash-text"
                            }`}
                        >
                            <span>Unread</span>
                            {unreadCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold leading-none bg-primary-green/15 text-primary-green">
                                    {badgeText}
                                </span>
                            )}
                            {unreadOnly && (
                                <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary-green" />
                            )}
                        </button>
                    </div>

                    {/* List Body */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                        {isLoading && notifications.length === 0 ? (
                            <NotificationListSkeleton />
                        ) : notifications.length === 0 ? (
                            <div className="py-14 px-6 text-center flex flex-col items-center justify-center">
                                <div className="w-11 h-11 rounded-full bg-dash-panel-2 border border-dash-border flex items-center justify-center text-dash-text-muted mb-3">
                                    <svg
                                        className="w-5 h-5"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                        strokeWidth="1.8"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                                        />
                                    </svg>
                                </div>
                                <p className="text-sm font-medium text-dash-text">
                                    {unreadOnly ? "You're all caught up" : "No notifications yet"}
                                </p>
                                <p className="text-xs text-dash-text-muted mt-1 max-w-[260px] leading-relaxed">
                                    {unreadOnly
                                        ? "You have no unread alerts right now."
                                        : "Order fills, wallet updates, and market notices will appear here."}
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-dash-border/40">
                                {notifications.map((item) => {
                                    const containerStyle =
                                        SEVERITY_CONTAINER_STYLES[item.severity] ??
                                        SEVERITY_CONTAINER_STYLES.INFO;
                                    const target = resolveNotificationTarget(item);
                                    const hasTarget = Boolean(target);
                                    const isExpanded = expandedIds.has(item.id);
                                    const categoryLabel =
                                        getNotificationCategoryLabel(item);
                                    const symbolBadge =
                                        typeof item.metadata?.symbol === "string"
                                            ? item.metadata.symbol
                                            : null;
                                    const ticketNumberBadge =
                                        typeof item.metadata?.ticketNumber === "string"
                                            ? item.metadata.ticketNumber
                                            : null;

                                    return (
                                        <div
                                            key={item.id}
                                            role="button"
                                            tabIndex={0}
                                            onClick={() => handleItemClick(item)}
                                            onKeyDown={(e) => {
                                                if (
                                                    e.key === "Enter" ||
                                                    e.key === " "
                                                ) {
                                                    e.preventDefault();
                                                    handleItemClick(item);
                                                }
                                            }}
                                            className={`group w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer focus:outline-none focus-visible:bg-dash-panel-2 ${
                                                item.isRead
                                                    ? "hover:bg-dash-panel-2/60"
                                                    : "bg-primary-green/[0.045] hover:bg-primary-green/[0.08]"
                                            }`}
                                        >
                                            <div
                                                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${containerStyle}`}
                                            >
                                                {getNotificationIcon(item)}
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                {/* Top row: Title + Time + Unread dot */}
                                                <div className="flex items-center justify-between gap-2">
                                                    <p
                                                        className={`text-[13px] truncate leading-snug ${
                                                            item.isRead
                                                                ? "font-medium text-dash-text/90"
                                                                : "font-semibold text-dash-text"
                                                        }`}
                                                    >
                                                        {item.title}
                                                    </p>

                                                    <div className="flex items-center gap-1.5 shrink-0">
                                                        <span className="text-[11px] text-dash-text-muted/75 tabular-nums">
                                                            {formatRelativeTime(
                                                                item.createdAt
                                                            )}
                                                        </span>
                                                        {!item.isRead && (
                                                            <span
                                                                className="w-2 h-2 rounded-full bg-primary-green shrink-0"
                                                                aria-label="Unread"
                                                            />
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Message */}
                                                <p
                                                    className={`text-xs text-dash-text-muted mt-1 leading-relaxed break-words ${
                                                        isExpanded
                                                            ? ""
                                                            : "line-clamp-2"
                                                    }`}
                                                >
                                                    {item.message}
                                                </p>

                                                {/* Bottom metadata & subtle hover actions */}
                                                <div className="flex items-center justify-between gap-2 mt-2">
                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                        <span
                                                            className={`text-[10px] font-medium px-1.5 py-0.5 rounded-md border ${
                                                                item.type ===
                                                                "SYSTEM_ANNOUNCEMENT"
                                                                    ? "bg-dash-accent/12 text-dash-accent border-dash-accent/25"
                                                                    : "bg-dash-panel-2 text-dash-text-muted border-dash-border/70"
                                                            }`}
                                                        >
                                                            {categoryLabel}
                                                        </span>
                                                        {symbolBadge && (
                                                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-dash-panel-2 text-dash-text border border-dash-border/70">
                                                                {symbolBadge}
                                                            </span>
                                                        )}
                                                        {ticketNumberBadge && (
                                                            <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-md bg-dash-panel-2 text-dash-text border border-dash-border/70">
                                                                {ticketNumberBadge}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="flex items-center gap-2 shrink-0">
                                                        {!item.isRead && (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    void markAsRead(
                                                                        item.id
                                                                    );
                                                                }}
                                                                className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-[11px] font-medium text-dash-text-muted hover:text-dash-text transition-opacity cursor-pointer"
                                                            >
                                                                Mark read
                                                            </button>
                                                        )}

                                                        {hasTarget && (
                                                            <span className="opacity-70 group-hover:opacity-100 text-[11px] font-medium text-primary-green inline-flex items-center gap-0.5 transition-opacity">
                                                                <span>Open</span>
                                                                <svg
                                                                    className="w-3 h-3 transition-transform group-hover:translate-x-0.5"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    viewBox="0 0 24 24"
                                                                    strokeWidth="2.2"
                                                                >
                                                                    <path
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                        d="M9 5l7 7-7 7"
                                                                    />
                                                                </svg>
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {hasMore && (
                        <div className="px-4 py-2.5 border-t border-dash-border/80 bg-dash-panel-2/25 shrink-0 text-center">
                            <button
                                type="button"
                                onClick={() => void loadMore()}
                                disabled={isLoadingMore}
                                className="w-full py-1.5 text-xs font-medium text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60"
                            >
                                {isLoadingMore ? (
                                    <>
                                        <Spinner size="sm" />
                                        <span>Loading older...</span>
                                    </>
                                ) : (
                                    <span>Load older notifications</span>
                                )}
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
