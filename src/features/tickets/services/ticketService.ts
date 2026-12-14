import { apiClient } from "@/config/apiClient";
import { API_ROUTES } from "@/constants/routes";
import { buildQueryParams } from "@/utils";
import type { ApiSuccessResponse } from "@/types";
import type { OrderResponseDTO } from "@/features/trading";
import type { PaginatedTopupHistoryResponseDTO } from "@/features/funds";
import type {
    AdminReplyMessageRequestDTO,
    AdminTicketDetailResponseDTO,
    AdminTicketMetricsDTO,
    AdminTicketsListResponseDTO,
    AdminTicketsQueryParams,
    AdminUpdateTicketStatusRequestDTO,
    CreateTicketMessageRequestDTO,
    CreateTicketRequestDTO,
    SupportTicketSummaryDTO,
    TicketMessageResponseDTO,
    TicketUploadSignatureDTO,
    UserTicketDetailResponseDTO,
    UserTicketsListResponseDTO,
    UserTicketsQueryParams,
} from "../types";

async function uploadSingleToCloudinary(
    file: File,
    getSignature: () => Promise<TicketUploadSignatureDTO>
): Promise<string> {
    const signatureData = await getSignature();

    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", signatureData.apiKey);
    formData.append("timestamp", signatureData.timestamp.toString());
    formData.append("signature", signatureData.signature);
    formData.append("folder", signatureData.folder);

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${signatureData.cloudName}/image/upload`,
        {
            method: "POST",
            body: formData,
        }
    );

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData?.error?.message || "Failed to upload attachment");
    }

    const data = await response.json();
    return data.secure_url as string;
}

export const ticketService = {
    getUserUploadSignature: async (): Promise<TicketUploadSignatureDTO> => {
        const response = await apiClient.get<ApiSuccessResponse<TicketUploadSignatureDTO>>(
            API_ROUTES.TICKETS.UPLOAD_SIGNATURE
        );
        return response.data.data;
    },

    getAdminUploadSignature: async (): Promise<TicketUploadSignatureDTO> => {
        const response = await apiClient.get<ApiSuccessResponse<TicketUploadSignatureDTO>>(
            API_ROUTES.ADMIN.TICKET_UPLOAD_SIGNATURE
        );
        return response.data.data;
    },

    uploadTicketImages: async (
        files: File[],
        mode: "user" | "admin"
    ): Promise<string[]> => {
        if (files.length === 0) return [];
        const getSignature =
            mode === "admin"
                ? ticketService.getAdminUploadSignature
                : ticketService.getUserUploadSignature;

        return Promise.all(
            files.map((file) => uploadSingleToCloudinary(file, getSignature))
        );
    },

    getUserTickets: async (
        params: UserTicketsQueryParams = {}
    ): Promise<UserTicketsListResponseDTO> => {
        const queryParams = buildQueryParams(
            {
                page: params.page ?? 1,
                limit: params.limit ?? 10,
                status: params.status,
                category: params.category,
                search: params.search,
            },
            { filterSentinelKeys: ["status", "category"] }
        );

        const response = await apiClient.get<ApiSuccessResponse<UserTicketsListResponseDTO>>(
            API_ROUTES.TICKETS.ROOT,
            { params: queryParams }
        );
        return response.data.data;
    },

    createTicket: async (
        payload: CreateTicketRequestDTO
    ): Promise<SupportTicketSummaryDTO> => {
        const response = await apiClient.post<ApiSuccessResponse<SupportTicketSummaryDTO>>(
            API_ROUTES.TICKETS.ROOT,
            payload
        );
        return response.data.data;
    },

    getUserTicketDetail: async (id: string): Promise<UserTicketDetailResponseDTO> => {
        const response = await apiClient.get<ApiSuccessResponse<UserTicketDetailResponseDTO>>(
            API_ROUTES.TICKETS.BY_ID(id)
        );
        return response.data.data;
    },

    replyToUserTicket: async (
        id: string,
        payload: CreateTicketMessageRequestDTO
    ): Promise<TicketMessageResponseDTO> => {
        const response = await apiClient.post<ApiSuccessResponse<TicketMessageResponseDTO>>(
            API_ROUTES.TICKETS.MESSAGES(id),
            payload
        );
        return response.data.data;
    },

    closeUserTicket: async (id: string): Promise<SupportTicketSummaryDTO> => {
        const response = await apiClient.patch<ApiSuccessResponse<SupportTicketSummaryDTO>>(
            API_ROUTES.TICKETS.CLOSE(id)
        );
        return response.data.data;
    },

    reopenUserTicket: async (id: string): Promise<SupportTicketSummaryDTO> => {
        const response = await apiClient.patch<ApiSuccessResponse<SupportTicketSummaryDTO>>(
            API_ROUTES.TICKETS.REOPEN(id)
        );
        return response.data.data;
    },

    getContextOrders: async (): Promise<OrderResponseDTO[]> => {
        const response = await apiClient.get<ApiSuccessResponse<OrderResponseDTO[]>>(
            API_ROUTES.ORDERS.ROOT,
            { params: { scope: "ALL" } }
        );
        return response.data.data;
    },

    getContextTopups: async (): Promise<PaginatedTopupHistoryResponseDTO> => {
        const response = await apiClient.get<
            ApiSuccessResponse<PaginatedTopupHistoryResponseDTO>
        >(API_ROUTES.WALLET.TOPUP_HISTORY, {
            params: { page: 1, limit: 10 },
        });
        return response.data.data;
    },

    getAdminMetrics: async (): Promise<AdminTicketMetricsDTO> => {
        const response = await apiClient.get<ApiSuccessResponse<AdminTicketMetricsDTO>>(
            API_ROUTES.ADMIN.TICKET_METRICS
        );
        return response.data.data;
    },

    getAdminTickets: async (
        params: AdminTicketsQueryParams = {}
    ): Promise<AdminTicketsListResponseDTO> => {
        const queryParams = buildQueryParams(
            {
                page: params.page ?? 1,
                limit: params.limit ?? 10,
                status: params.status,
                category: params.category,
                priority: params.priority,
                awaitingAdminReply:
                    params.awaitingAdminReply === true
                        ? "true"
                        : params.awaitingAdminReply === false
                        ? "false"
                        : undefined,
                search: params.search,
            },
            { filterSentinelKeys: ["status", "category", "priority"] }
        );

        const response = await apiClient.get<ApiSuccessResponse<AdminTicketsListResponseDTO>>(
            API_ROUTES.ADMIN.TICKETS,
            { params: queryParams }
        );
        return response.data.data;
    },

    getAdminTicketDetail: async (id: string): Promise<AdminTicketDetailResponseDTO> => {
        const response = await apiClient.get<ApiSuccessResponse<AdminTicketDetailResponseDTO>>(
            API_ROUTES.ADMIN.TICKET_BY_ID(id)
        );
        return response.data.data;
    },

    replyToAdminTicket: async (
        id: string,
        payload: AdminReplyMessageRequestDTO
    ): Promise<TicketMessageResponseDTO> => {
        const response = await apiClient.post<ApiSuccessResponse<TicketMessageResponseDTO>>(
            API_ROUTES.ADMIN.TICKET_MESSAGES(id),
            payload
        );
        return response.data.data;
    },

    updateAdminTicketStatus: async (
        id: string,
        payload: AdminUpdateTicketStatusRequestDTO
    ): Promise<SupportTicketSummaryDTO> => {
        const response = await apiClient.patch<ApiSuccessResponse<SupportTicketSummaryDTO>>(
            API_ROUTES.ADMIN.TICKET_STATUS(id),
            payload
        );
        return response.data.data;
    },
};
