import { apiClient } from "@/config/apiClient";
import { API_ROUTES } from "@/constants/routes";
import { buildQueryParams } from "@/utils";
import type { ApiSuccessResponse } from "@/types";
import type {
    WalletOverviewDTO,
    PaginatedWalletStatementResponseDTO,
    GetWalletStatementParams,
    CreateTopupOrderResponseDTO,
    VerifyTopupPaymentRequestDTO,
    VerifyTopupPaymentResponseDTO,
    FailTopupPaymentRequestDTO,
    FailTopupPaymentResponseDTO,
    PaginatedTopupHistoryResponseDTO,
    GetTopupHistoryParams,
} from "../types";

export const fundsService = {
    getOverview: async (): Promise<WalletOverviewDTO> => {
        const response = await apiClient.get<ApiSuccessResponse<WalletOverviewDTO>>(
            API_ROUTES.WALLET.OVERVIEW
        );
        return response.data.data;
    },

    getStatement: async (
        params: GetWalletStatementParams = {}
    ): Promise<PaginatedWalletStatementResponseDTO> => {
        const queryParams = buildQueryParams(
            {
                page: params.page ?? 1,
                limit: params.limit ?? 10,
                search: params.search,
                type: params.type,
                startDate: params.startDate,
                endDate: params.endDate,
            },
            { filterSentinelKeys: ["type"] }
        );

        const response = await apiClient.get<
            ApiSuccessResponse<PaginatedWalletStatementResponseDTO>
        >(API_ROUTES.WALLET.STATEMENT, { params: queryParams });

        return response.data.data;
    },

    createTopupOrder: async (realAmount: number): Promise<CreateTopupOrderResponseDTO> => {
        const response = await apiClient.post<ApiSuccessResponse<CreateTopupOrderResponseDTO>>(
            API_ROUTES.WALLET.CREATE_ORDER,
            { realAmount }
        );
        return response.data.data;
    },

    verifyTopupPayment: async (
        data: VerifyTopupPaymentRequestDTO
    ): Promise<VerifyTopupPaymentResponseDTO> => {
        const response = await apiClient.post<ApiSuccessResponse<VerifyTopupPaymentResponseDTO>>(
            API_ROUTES.WALLET.VERIFY_PAYMENT,
            data
        );
        return response.data.data;
    },

    failTopupPayment: async (
        data: FailTopupPaymentRequestDTO
    ): Promise<FailTopupPaymentResponseDTO> => {
        const response = await apiClient.post<ApiSuccessResponse<FailTopupPaymentResponseDTO>>(
            API_ROUTES.WALLET.FAIL_PAYMENT,
            data
        );
        return response.data.data;
    },

    getTopupHistory: async (
        params: GetTopupHistoryParams = {}
    ): Promise<PaginatedTopupHistoryResponseDTO> => {
        const queryParams = buildQueryParams(
            {
                page: params.page ?? 1,
                limit: params.limit ?? 10,
                search: params.search,
                status: params.status,
                startDate: params.startDate,
                endDate: params.endDate,
            },
            { filterSentinelKeys: ["status"] }
        );

        const response = await apiClient.get<ApiSuccessResponse<PaginatedTopupHistoryResponseDTO>>(
            API_ROUTES.WALLET.TOPUP_HISTORY,
            { params: queryParams }
        );

        return response.data.data;
    },
};
