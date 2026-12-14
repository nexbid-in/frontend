import { apiClient } from "@/config/apiClient";
import { API_ROUTES } from "@/constants/routes";
import type { ApiSuccessResponse } from "@/types";
import type {
    AdminBroadcastsResponseDTO,
    BroadcastNotificationRequestDTO,
    GetBroadcastsParams,
    GetNotificationsParams,
    MarkAllReadResponseDTO,
    NotificationItem,
    NotificationsListResponseDTO,
    UnreadCountResponseDTO,
} from "../types";

export const notificationService = {
    getNotifications: async ({
        page = 1,
        limit = 20,
        unreadOnly = false,
    }: GetNotificationsParams = {}): Promise<NotificationsListResponseDTO> => {
        const response = await apiClient.get<ApiSuccessResponse<NotificationsListResponseDTO>>(
            API_ROUTES.NOTIFICATIONS.ROOT,
            {
                params: { page, limit, unreadOnly },
            }
        );
        return response.data.data;
    },

    getUnreadCount: async (): Promise<UnreadCountResponseDTO> => {
        const response = await apiClient.get<ApiSuccessResponse<UnreadCountResponseDTO>>(
            API_ROUTES.NOTIFICATIONS.UNREAD_COUNT
        );
        return response.data.data;
    },

    markNotificationAsRead: async (id: string): Promise<NotificationItem> => {
        const response = await apiClient.patch<ApiSuccessResponse<NotificationItem>>(
            API_ROUTES.NOTIFICATIONS.MARK_READ(id)
        );
        return response.data.data;
    },

    markAllNotificationsAsRead: async (): Promise<MarkAllReadResponseDTO> => {
        const response = await apiClient.patch<ApiSuccessResponse<MarkAllReadResponseDTO>>(
            API_ROUTES.NOTIFICATIONS.MARK_ALL_READ
        );
        return response.data.data;
    },

    broadcastSystemNotification: async (
        payload: BroadcastNotificationRequestDTO
    ): Promise<NotificationItem> => {
        const response = await apiClient.post<ApiSuccessResponse<NotificationItem>>(
            API_ROUTES.ADMIN.NOTIFICATIONS_BROADCAST,
            payload
        );
        return response.data.data;
    },

    getBroadcastHistory: async ({
        page = 1,
        limit = 10,
        severity,
        search,
    }: GetBroadcastsParams = {}): Promise<AdminBroadcastsResponseDTO> => {
        const params: Record<string, string | number> = { page, limit };
        if (severity && severity !== "ALL") {
            params.severity = severity;
        }
        if (search && search.trim()) {
            params.search = search.trim();
        }
        const response = await apiClient.get<ApiSuccessResponse<AdminBroadcastsResponseDTO>>(
            API_ROUTES.ADMIN.NOTIFICATIONS_BROADCAST,
            { params }
        );
        return response.data.data;
    },
};
