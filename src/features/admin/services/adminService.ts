import { apiClient } from "@/config/apiClient";
import { API_ROUTES } from "@/constants/routes";
import { buildQueryParams } from "@/utils";
import type { PaginationMeta } from "@/types";
import type {
    AdminDashboardDTO,
    AdminDashboardRange,
    AdminFundsMetricsDTO,
    AdminOrderDetailsDTO,
    AdminOrderMetricsDTO,
    AdminOrdersQueryDTO,
    AdminPaymentsQueryDTO,
    AdminReconcilePaymentResponseDTO,
    AdminWalletsQueryDTO,
    PaginatedAdminOrdersResponseDTO,
    PaginatedAdminPaymentsResponseDTO,
    PaginatedAdminWalletsResponseDTO,
    AdminCurrencyRateResponseDTO,
    UpdateCurrencyRateInputDTO,
    UpdateCurrencyRateResponseDTO,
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
    communityModeration?: {
        isBanned: boolean;
        isMuted: boolean;
        mutedUntil?: string | null;
        bannedAt?: string | null;
        reason?: string | null;
    } | null;
    isCommunityBanned?: boolean;
    isCommunityMuted?: boolean;
    communityMutedUntil?: string | null;
    communityBannedAt?: string | null;
    communityModerationReason?: string | null;
};

export interface PaginatedUsersResponseDTO {
    users: AdminUserListItemDTO[];
    pagination: PaginationMeta & {
        totalUsers: number;
    };
}

export const adminService = {
    getDashboard: async (range: AdminDashboardRange = "30d"): Promise<AdminDashboardDTO> => {
        const response = await apiClient.get<{ data: AdminDashboardDTO }>(
            API_ROUTES.ADMIN.DASHBOARD,
            { params: { range } }
        );
        return response.data.data;
    },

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

    getFundsMetrics: async (): Promise<AdminFundsMetricsDTO> => {
        const response = await apiClient.get<{ data: AdminFundsMetricsDTO }>(
            API_ROUTES.ADMIN.FUNDS_METRICS
        );
        return response.data.data;
    },

    getFundsPayments: async (
        query: AdminPaymentsQueryDTO
    ): Promise<PaginatedAdminPaymentsResponseDTO> => {
        const params = buildQueryParams(
            {
                page: query.page,
                limit: query.limit,
                search: query.search,
                status: query.status,
                startDate: query.startDate,
                endDate: query.endDate,
            },
            { filterSentinelKeys: ["status"] }
        );

        const response = await apiClient.get<{ data: PaginatedAdminPaymentsResponseDTO }>(
            API_ROUTES.ADMIN.FUNDS_PAYMENTS,
            { params }
        );
        return response.data.data;
    },

    reconcileFundsPayment: async (
        paymentOrderId: string
    ): Promise<AdminReconcilePaymentResponseDTO> => {
        const response = await apiClient.post<{ data: AdminReconcilePaymentResponseDTO }>(
            API_ROUTES.ADMIN.FUNDS_RECONCILE_PAYMENT(paymentOrderId)
        );
        return response.data.data;
    },

    getFundsWallets: async (
        query: AdminWalletsQueryDTO
    ): Promise<PaginatedAdminWalletsResponseDTO> => {
        const params = buildQueryParams(
            {
                page: query.page,
                limit: query.limit,
                search: query.search,
                status: query.status,
            },
            { filterSentinelKeys: ["status"] }
        );

        const response = await apiClient.get<{ data: PaginatedAdminWalletsResponseDTO }>(
            API_ROUTES.ADMIN.FUNDS_WALLETS,
            { params }
        );
        return response.data.data;
    },

    updateWalletStatus: async (
        userId: string,
        status: "ACTIVE" | "FROZEN"
    ): Promise<void> => {
        await apiClient.patch(API_ROUTES.ADMIN.FUNDS_WALLET_STATUS(userId), { status });
    },

    getFundsCurrencyRate: async (
        page: number = 1,
        limit: number = 20
    ): Promise<AdminCurrencyRateResponseDTO> => {
        const response = await apiClient.get<{ data: AdminCurrencyRateResponseDTO }>(
            API_ROUTES.ADMIN.FUNDS_CURRENCY_RATE,
            { params: { page, limit } }
        );
        return response.data.data;
    },

    updateFundsCurrencyRate: async (
        payload: UpdateCurrencyRateInputDTO
    ): Promise<UpdateCurrencyRateResponseDTO> => {
        const response = await apiClient.patch<{ data: UpdateCurrencyRateResponseDTO }>(
            API_ROUTES.ADMIN.FUNDS_CURRENCY_RATE,
            payload
        );
        return response.data.data;
    },
};
