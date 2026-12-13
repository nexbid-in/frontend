import { useCallback, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Spinner } from "@/components/ui";
import { useClickOutside, useEscapeKey } from "@/hooks";
import { useAppSelector } from "@/store/hooks";
import { useNotifications } from "../hooks/useNotifications";
import {
    formatRelativeTime,
    resolveNotificationTarget,
} from "../utils/notificationUtils";
import type { NotificationItem, NotificationSeverity } from "../types";

const SEVERITY_STYLES: Record<
    NotificationSeverity,
    { container: string; icon: ReactNode }
> = {
    SUCCESS: {
        container: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
        icon: (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.2"
                    d="M5 13l4 4L19 7"
                />
            </svg>
        ),
    },
    WARNING: {
        container: "bg-amber-500/10 text-amber-400 border-amber-500/20",
        icon: (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                />
            </svg>
        ),
    },
    CRITICAL: {
        container: "bg-rose-500/10 text-rose-400 border-rose-500/20",
        icon: (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 7.5h.01"
                />
            </svg>
        ),
    },
    INFO: {
        container: "bg-blue-500/10 text-blue-400 border-blue-500/20",
        icon: (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
            </svg>
        ),
    },
};

function NotificationListSkeleton() {
    return (
        <div className="divide-y divide-dash-border/60">
            {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="px-4 py-3.5 flex items-start gap-3 animate-pulse">
                    <div className="w-8 h-8 rounded-lg bg-dash-panel-2 shrink-0" />
                    <div className="flex-1 space-y-2">
                        <div className="h-3.5 w-2/3 rounded bg-dash-panel-2" />
                        <div className="h-3 w-full rounded bg-dash-panel-2" />
                        <div className="h-2.5 w-1/4 rounded bg-dash-panel-2" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function NotificationBell() {
    const [isOpen, setIsOpen] = useState(false);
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

    const handleItemClick = async (item: NotificationItem) => {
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
            navigate(
                target.path,
                target.symbol ? { state: { symbol: target.symbol } } : undefined
            );
        }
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
                className={`relative p-1.5 rounded-md transition-colors cursor-pointer flex items-center justify-center ${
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
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold leading-none flex items-center justify-center shadow-sm ring-2 ring-dash-panel">
                        {badgeText}
                    </span>
                )}
            </button>

            {isOpen && (
                <div
                    role="dialog"
                    aria-label="Notification Center"
                    className="absolute right-0 top-full mt-2 w-[380px] max-w-[calc(100vw-2rem)] bg-dash-panel border border-dash-border rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col max-h-[520px] animate-in fade-in zoom-in-95 duration-100"
                >
                    <div className="px-4 py-3 border-b border-dash-border flex items-center justify-between gap-2 shrink-0">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-dash-text">
                                Notifications
                            </h3>
                            {unreadCount > 0 && (
                                <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-primary-green/15 text-primary-green">
                                    {unreadCount} new
                                </span>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => void markAllAsRead()}
                            disabled={unreadCount === 0 || isMarkingAllRead}
                            className="text-xs font-medium text-primary-green hover:text-primary-green-hover disabled:text-dash-text-muted/50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                            {isMarkingAllRead ? "Marking..." : "Mark all as read"}
                        </button>
                    </div>

                    <div className="px-4 py-2 border-b border-dash-border/70 bg-dash-panel-2/40 shrink-0">
                        <div className="inline-flex rounded-lg bg-dash-panel-2 p-0.5 border border-dash-border/60">
                            <button
                                type="button"
                                onClick={() => setUnreadOnly(false)}
                                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                                    !unreadOnly
                                        ? "bg-dash-panel text-dash-text shadow-sm"
                                        : "text-dash-text-muted hover:text-dash-text"
                                }`}
                            >
                                All
                            </button>
                            <button
                                type="button"
                                onClick={() => setUnreadOnly(true)}
                                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                                    unreadOnly
                                        ? "bg-dash-panel text-dash-text shadow-sm"
                                        : "text-dash-text-muted hover:text-dash-text"
                                }`}
                            >
                                Unread
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                        {isLoading && notifications.length === 0 ? (
                            <NotificationListSkeleton />
                        ) : notifications.length === 0 ? (
                            <div className="py-12 px-6 text-center flex flex-col items-center justify-center">
                                <div className="w-10 h-10 rounded-full bg-dash-panel-2 border border-dash-border flex items-center justify-center text-dash-text-muted mb-3">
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
                                    {unreadOnly ? "You're all caught up!" : "No notifications yet"}
                                </p>
                                <p className="text-xs text-dash-text-muted mt-1">
                                    {unreadOnly
                                        ? "No unread notifications at the moment."
                                        : "Order updates, wallet alerts, and announcements will appear here."}
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-dash-border/60">
                                {notifications.map((item) => {
                                    const style = SEVERITY_STYLES[item.severity] ?? SEVERITY_STYLES.INFO;
                                    const hasTarget = Boolean(resolveNotificationTarget(item));

                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => void handleItemClick(item)}
                                            className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                                                item.isRead
                                                    ? "hover:bg-dash-panel-2/60"
                                                    : "bg-primary-green/[0.04] hover:bg-primary-green/[0.08]"
                                            }`}
                                        >
                                            <div
                                                className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${style.container}`}
                                            >
                                                {style.icon}
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                                        <span
                                                            className={`text-xs font-semibold truncate ${
                                                                item.isRead
                                                                    ? "text-dash-text"
                                                                    : "text-dash-text"
                                                            }`}
                                                        >
                                                            {item.title}
                                                        </span>
                                                        {item.isGlobal && (
                                                            <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-dash-accent/15 text-dash-accent border border-dash-accent/25 shrink-0">
                                                                Announcement
                                                            </span>
                                                        )}
                                                    </div>

                                                    {!item.isRead && (
                                                        <span
                                                            className="w-2 h-2 rounded-full bg-primary-green shrink-0 mt-1"
                                                            aria-label="Unread"
                                                        />
                                                    )}
                                                </div>

                                                <p className="text-xs text-dash-text-muted mt-0.5 leading-relaxed line-clamp-2 break-words">
                                                    {item.message}
                                                </p>

                                                <div className="flex items-center justify-between mt-1.5">
                                                    <span className="text-[11px] text-dash-text-muted/80">
                                                        {formatRelativeTime(item.createdAt)}
                                                    </span>
                                                    {hasTarget && (
                                                        <span className="text-[11px] font-medium text-primary-green/90">
                                                            View &rarr;
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {hasMore && (
                        <div className="px-4 py-2.5 border-t border-dash-border bg-dash-panel-2/30 shrink-0 text-center">
                            <button
                                type="button"
                                onClick={() => void loadMore()}
                                disabled={isLoadingMore}
                                className="w-full py-1.5 text-xs font-medium text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 rounded-md transition-colors cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60"
                            >
                                {isLoadingMore ? (
                                    <>
                                        <Spinner size="sm" />
                                        <span>Loading older...</span>
                                    </>
                                ) : (
                                    <span>Load more</span>
                                )}
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
