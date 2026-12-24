import { apiClient } from "@/config/apiClient";
import { API_ROUTES } from "@/constants/routes";
import { buildQueryParams } from "@/utils";
import type {
    AdminStocksQuery,
    AdminStocksData,
    AdminStockItem,
    CreateStockInput,
    UpdateStockInput,
    UpdateStockStatusInput,
} from "../types";

export const adminStockService = {
    getAdminStocks: async (query: AdminStocksQuery = {}): Promise<AdminStocksData> => {
        const params = buildQueryParams(
            {
                page: query.page,
                limit: query.limit,
                query: query.query,
                type: query.type,
                isActive: query.isActive,
                isTradable: query.isTradable,
            },
            { filterSentinelKeys: ["type"] }
        );

        const response = await apiClient.get<{ data: AdminStocksData }>(
            API_ROUTES.ADMIN.STOCKS,
            { params }
        );
        return response.data.data;
    },

    createStock: async (payload: CreateStockInput): Promise<AdminStockItem> => {
        const response = await apiClient.post<{ data: AdminStockItem }>(
            API_ROUTES.ADMIN.STOCKS,
            payload
        );
        return response.data.data;
    },

    updateStockStatus: async (
        stockId: string,
        payload: UpdateStockStatusInput
    ): Promise<AdminStockItem> => {
        const response = await apiClient.patch<{ data: AdminStockItem }>(
            API_ROUTES.ADMIN.STOCK_STATUS(stockId),
            payload
        );
        return response.data.data;
    },

    updateStock: async (
        stockId: string,
        payload: UpdateStockInput
    ): Promise<AdminStockItem> => {
        const response = await apiClient.put<{ data: AdminStockItem }>(
            API_ROUTES.ADMIN.STOCK_DETAILS(stockId),
            payload
        );
        return response.data.data;
    },

    deleteStock: async (stockId: string): Promise<void> => {
        await apiClient.delete(API_ROUTES.ADMIN.STOCK_DETAILS(stockId));
    },
};
