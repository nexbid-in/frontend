import { createContext, useContext } from "react";
import type { NotificationWsStatus } from "../services/notificationWebSocketService";
import type { NotificationItem } from "../types";

export interface NotificationContextValue {
    notifications: NotificationItem[];
    unreadCount: number;
    unreadOnly: boolean;
    isLoading: boolean;
    isLoadingMore: boolean;
    isMarkingAllRead: boolean;
    hasMore: boolean;
    wsStatus: NotificationWsStatus;
    setUnreadOnly: (unreadOnly: boolean) => void;
    loadMore: () => Promise<void>;
    refresh: () => Promise<void>;
    markAsRead: (id: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
}

export const NotificationContext = createContext<NotificationContextValue | null>(null);

export function useNotifications(): NotificationContextValue {
    const ctx = useContext(NotificationContext);
    if (!ctx) {
        throw new Error("useNotifications must be used within a NotificationProvider");
    }
    return ctx;
}
