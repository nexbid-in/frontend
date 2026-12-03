import { apiClient } from "@/config/apiClient";
import { API_ROUTES } from "@/constants/routes";
import { buildQueryParams } from "@/utils";
import type { PaginationMeta } from "@/types";
import type {
    AdminOrdersQueryDTO,
    AdminOrderMetricsDTO,
    AdminOrderDetailsDTO,
    PaginatedAdminOrdersResponseDTO,
} from "../types";

export type AdminUserListItemDTO = {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    profileImage: string | null;
    isBlocked: boolean;
    createdAt: string | Date;
    lastActiveAt: string | Date | null;
};

export interface PaginatedUsersResponseDTO {
    users: AdminUserListItemDTO[];
    pagination: PaginationMeta & {
        totalUsers: number;
    };
}

export const adminService = {
    getUsers: async (
        page: number = 1,
        limit: number = 6,
        search?: string,
        status?: string
    ): Promise<PaginatedUsersResponseDTO> => {
        const params = buildQueryParams(
            {
                page,
                limit,
                search,
                status: status && status !== "all" ? status.toUpperCase() : undefined,
            }
        );

        const response = await apiClient.get<{ data: PaginatedUsersResponseDTO }>(
            API_ROUTES.ADMIN.USERS,
            { params }
        );
        return response.data.data;
    },

    updateUserStatus: async (userId: string): Promise<void> => {
        await apiClient.patch(API_ROUTES.ADMIN.USER_STATUS(userId));
    },

    getOrders: async (query: AdminOrdersQueryDTO): Promise<PaginatedAdminOrdersResponseDTO> => {
        const params = buildQueryParams(
            {
                page: query.page,
                limit: query.limit,
                search: query.search,
                status: query.status,
                side: query.side,
                productType: query.productType,
                isAmo: query.isAmo,
                startDate: query.startDate,
                endDate: query.endDate,
            },
            { filterSentinelKeys: ["status", "side", "productType"] }
        );

        const response = await apiClient.get<{ data: PaginatedAdminOrdersResponseDTO }>(
            API_ROUTES.ADMIN.ORDERS,
            { params }
        );
        return response.data.data;
    },

    getOrderMetrics: async (): Promise<AdminOrderMetricsDTO> => {
        const response = await apiClient.get<{ data: AdminOrderMetricsDTO }>(
            API_ROUTES.ADMIN.ORDER_METRICS
        );
        return response.data.data;
    },

    getOrderDetails: async (orderId: string): Promise<AdminOrderDetailsDTO> => {
        const response = await apiClient.get<{ data: AdminOrderDetailsDTO }>(
            API_ROUTES.ADMIN.ORDER_DETAILS(orderId)
        );
        return response.data.data;
    },

    cancelOrder: async (orderId: string): Promise<void> => {
        await apiClient.post(API_ROUTES.ADMIN.CANCEL_ORDER(orderId));
    },
};
