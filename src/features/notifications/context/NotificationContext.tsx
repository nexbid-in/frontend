import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { APP_ROUTES } from "@/constants/routes";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";
import {
    NotificationContext,
    type NotificationContextValue,
} from "../hooks/useNotifications";
import { notificationService } from "../services/notificationService";
import {
    NotificationWebSocketClient,
    type NotificationWsStatus,
} from "../services/notificationWebSocketService";
import {
    mapSeverityToToastType,
    wasOrderToastRecentlyShown,
} from "../utils/notificationUtils";
import type { NotificationItem, SupportTicketUpdatedEvent } from "../types";

const PAGE_LIMIT = 20;
const TOAST_COOLDOWN_MS = 1500;

function deduplicateById(items: NotificationItem[]): NotificationItem[] {
    const seen = new Set<string>();
    const result: NotificationItem[] = [];
    for (const item of items) {
        if (!seen.has(item.id)) {
            seen.add(item.id);
            result.push(item);
        }
    }
    return result;
}

export function NotificationProvider({ children }: { children: ReactNode }) {
    const dispatch = useAppDispatch();
    const queryClient = useQueryClient();
    const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
    const userId = useAppSelector((state) => state.auth.user?.id);
    const userRole = useAppSelector((state) => state.auth.user?.role);
    const isSessionActive = isAuthenticated && Boolean(userId);

    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [unreadOnly, setUnreadOnlyState] = useState(false);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);
    const [wsStatus, setWsStatus] = useState<NotificationWsStatus>("disconnected");

    const unreadOnlyRef = useRef(unreadOnly);
    unreadOnlyRef.current = unreadOnly;

    const lastToastAtRef = useRef<number>(0);
    const seenNotificationIdsRef = useRef<Set<string>>(new Set());
    const wsClientRef = useRef<NotificationWebSocketClient | null>(null);

    const invalidateRelatedQueries = useCallback(
        (item: NotificationItem) => {
            switch (item.type) {
                case "ORDER_EXECUTED":
                case "ORDER_REJECTED":
                case "ORDER_CANCELLED":
                case "AMO_DISPATCHED":
                case "AUTO_SQUARE_OFF":
                case "EOD_ORDER_EXPIRED":
                    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.orders.all });
                    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.portfolio.all });
                    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.wallet.all });
                    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard.all });
                    break;
                case "PAYMENT_SUCCESS":
                case "PAYMENT_FAILED":
                case "WALLET_STATUS_CHANGED":
                    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.wallet.all });
                    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard.all });
                    break;
                case "INSTRUMENT_LISTED":
                case "INSTRUMENT_STATUS_CHANGED":
                    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stocks.all });
                    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.watchlist.all });
                    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.market.all });
                    break;
                case "ACCOUNT_STATUS_CHANGED":
                    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.profile.details() });
                    break;
                case "TICKET_CREATED":
                case "TICKET_REPLIED":
                case "TICKET_STATUS_CHANGED":
                    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tickets.lists() });
                    if (typeof item.metadata?.ticketId === "string") {
                        queryClient.invalidateQueries({
                            queryKey: QUERY_KEYS.tickets.detail(item.metadata.ticketId),
                        });
                    }
                    if (userRole === "ADMIN") {
                        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.ticketMetrics() });
                        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.ticketQueues() });
                        if (typeof item.metadata?.ticketId === "string") {
                            queryClient.invalidateQueries({
                                queryKey: QUERY_KEYS.admin.ticketDetail(item.metadata.ticketId),
                            });
                        }
                    }
                    break;
                default:
                    break;
            }
        },
        [queryClient, userRole]
    );

    const handleSupportTicketUpdated = useCallback(
        (payload: SupportTicketUpdatedEvent) => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tickets.lists() });
            if (payload.ticketId) {
                queryClient.invalidateQueries({
                    queryKey: QUERY_KEYS.tickets.detail(payload.ticketId),
                });
            }
            if (userRole === "ADMIN") {
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.ticketMetrics() });
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.ticketQueues() });
                if (payload.ticketId) {
                    queryClient.invalidateQueries({
                        queryKey: QUERY_KEYS.admin.ticketDetail(payload.ticketId),
                    });
                }
            }
        },
        [queryClient, userRole]
    );

    const syncInitialNotifications = useCallback(
        async (filterUnreadOnly: boolean) => {
            setIsLoading(true);
            try {
                const data = await notificationService.getNotifications({
                    page: 1,
                    limit: PAGE_LIMIT,
                    unreadOnly: filterUnreadOnly,
                });
                const deduped = deduplicateById(data.notifications);
                deduped.forEach((n) => seenNotificationIdsRef.current.add(n.id));
                setNotifications(deduped);
                setUnreadCount(data.unreadCount);
                setPage(data.pagination.page);
                setTotalPages(Math.max(1, data.pagination.totalPages));
            } catch {
                // Keep existing state if background sync fails
            } finally {
                setIsLoading(false);
            }
        },
        []
    );

    const handleIncomingNotification = useCallback(
        (item: NotificationItem) => {
            const alreadySeen = seenNotificationIdsRef.current.has(item.id);
            seenNotificationIdsRef.current.add(item.id);

            if (!alreadySeen) {
                setNotifications((prev) => {
                    if (prev.some((n) => n.id === item.id)) {
                        return prev;
                    }
                    if (unreadOnlyRef.current && item.isRead) {
                        return prev;
                    }
                    return [item, ...prev];
                });

                if (!item.isRead) {
                    setUnreadCount((prev) => prev + 1);
                }
            }

            invalidateRelatedQueries(item);

            const orderId =
                typeof item.metadata?.orderId === "string"
                    ? item.metadata.orderId
                    : undefined;
            if (item.type === "ORDER_EXECUTED" && wasOrderToastRecentlyShown(orderId)) {
                return;
            }

            if (
                item.type === "COMMUNITY_MENTION" &&
                typeof window !== "undefined" &&
                document.visibilityState === "visible" &&
                window.location.pathname.startsWith(APP_ROUTES.USER.COMMUNITY)
            ) {
                return;
            }

            const now = Date.now();
            const isCritical = item.severity === "CRITICAL";
            if (!isCritical && now - lastToastAtRef.current < TOAST_COOLDOWN_MS) {
                return;
            }
            lastToastAtRef.current = now;

            dispatch(
                showToast({
                    title: item.title,
                    message: item.message,
                    type: mapSeverityToToastType(item.severity),
                })
            );
        },
        [dispatch, invalidateRelatedQueries]
    );

    useEffect(() => {
        if (!isSessionActive) {
            wsClientRef.current?.disconnect();
            seenNotificationIdsRef.current.clear();
            setNotifications([]);
            setUnreadCount(0);
            setPage(1);
            setTotalPages(1);
            setWsStatus("disconnected");
            return;
        }

        const client =
            wsClientRef.current ??
            new NotificationWebSocketClient({
                onNotification: handleIncomingNotification,
                onSupportTicketUpdated: handleSupportTicketUpdated,
                onConnected: () => {
                    void syncInitialNotifications(unreadOnlyRef.current);
                },
                onStatusChange: setWsStatus,
            });

        client.updateCallbacks({
            onNotification: handleIncomingNotification,
            onSupportTicketUpdated: handleSupportTicketUpdated,
            onConnected: () => {
                void syncInitialNotifications(unreadOnlyRef.current);
            },
            onStatusChange: setWsStatus,
        });

        wsClientRef.current = client;
        client.connect();
        void syncInitialNotifications(unreadOnlyRef.current);

        const handleResume = () => {
            if (document.visibilityState === "visible") {
                client.ensureConnected();
            }
        };

        document.addEventListener("visibilitychange", handleResume);
        window.addEventListener("online", handleResume);

        return () => {
            document.removeEventListener("visibilitychange", handleResume);
            window.removeEventListener("online", handleResume);
            client.disconnect();
        };
    }, [
        isSessionActive,
        userId,
        handleIncomingNotification,
        handleSupportTicketUpdated,
        syncInitialNotifications,
    ]);

    const setUnreadOnly = useCallback(
        (nextUnreadOnly: boolean) => {
            setUnreadOnlyState(nextUnreadOnly);
            if (isSessionActive) {
                void syncInitialNotifications(nextUnreadOnly);
            }
        },
        [isSessionActive, syncInitialNotifications]
    );

    const refresh = useCallback(async () => {
        if (!isSessionActive) return;
        await syncInitialNotifications(unreadOnlyRef.current);
    }, [isSessionActive, syncInitialNotifications]);

    const loadMore = useCallback(async () => {
        if (!isSessionActive || isLoadingMore || page >= totalPages) return;
        const nextPage = page + 1;
        setIsLoadingMore(true);
        try {
            const data = await notificationService.getNotifications({
                page: nextPage,
                limit: PAGE_LIMIT,
                unreadOnly: unreadOnlyRef.current,
            });
            data.notifications.forEach((n) => seenNotificationIdsRef.current.add(n.id));
            setNotifications((prev) => deduplicateById([...prev, ...data.notifications]));
            setUnreadCount(data.unreadCount);
            setPage(data.pagination.page);
            setTotalPages(Math.max(1, data.pagination.totalPages));
        } catch {
            dispatch(
                showToast({
                    title: "Failed to load notifications",
                    message: "Could not load older notifications. Please try again.",
                    type: "error",
                })
            );
        } finally {
            setIsLoadingMore(false);
        }
    }, [isSessionActive, isLoadingMore, page, totalPages, dispatch]);

    const markAsRead = useCallback(
        async (id: string) => {
            const target = notifications.find((n) => n.id === id);
            if (!target || target.isRead) return;

            const prevNotifications = notifications;
            const prevUnreadCount = unreadCount;
            const readAt = new Date().toISOString();

            setNotifications((prev) =>
                unreadOnlyRef.current
                    ? prev.filter((n) => n.id !== id)
                    : prev.map((n) =>
                          n.id === id ? { ...n, isRead: true, readAt } : n
                      )
            );
            setUnreadCount((prev) => Math.max(0, prev - 1));

            try {
                const updated = await notificationService.markNotificationAsRead(id);
                setNotifications((prev) =>
                    unreadOnlyRef.current
                        ? prev.filter((n) => n.id !== id)
                        : prev.map((n) => (n.id === id ? updated : n))
                );
            } catch {
                setNotifications(prevNotifications);
                setUnreadCount(prevUnreadCount);
                dispatch(
                    showToast({
                        title: "Update Failed",
                        message: "Could not mark notification as read.",
                        type: "error",
                    })
                );
            }
        },
        [notifications, unreadCount, dispatch]
    );

    const markAllAsRead = useCallback(async () => {
        if (unreadCount === 0 || isMarkingAllRead) return;

        const prevNotifications = notifications;
        const prevUnreadCount = unreadCount;
        const readAt = new Date().toISOString();

        setIsMarkingAllRead(true);
        setUnreadCount(0);
        setNotifications((prev) =>
            unreadOnlyRef.current
                ? []
                : prev.map((n) => (n.isRead ? n : { ...n, isRead: true, readAt }))
        );

        try {
            await notificationService.markAllNotificationsAsRead();
        } catch {
            setNotifications(prevNotifications);
            setUnreadCount(prevUnreadCount);
            dispatch(
                showToast({
                    title: "Update Failed",
                    message: "Could not mark all notifications as read.",
                    type: "error",
                })
            );
        } finally {
            setIsMarkingAllRead(false);
        }
    }, [unreadCount, isMarkingAllRead, notifications, dispatch]);

    const value = useMemo<NotificationContextValue>(
        () => ({
            notifications,
            unreadCount,
            unreadOnly,
            isLoading,
            isLoadingMore,
            isMarkingAllRead,
            hasMore: page < totalPages,
            wsStatus,
            setUnreadOnly,
            loadMore,
            refresh,
            markAsRead,
            markAllAsRead,
        }),
        [
            notifications,
            unreadCount,
            unreadOnly,
            isLoading,
            isLoadingMore,
            isMarkingAllRead,
            page,
            totalPages,
            wsStatus,
            setUnreadOnly,
            loadMore,
            refresh,
            markAsRead,
            markAllAsRead,
        ]
    );

    return (
        <NotificationContext.Provider value={value}>
            {children}
        </NotificationContext.Provider>
    );
}
