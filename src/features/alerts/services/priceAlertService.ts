import { apiClient } from "@/config/apiClient";
import { API_ROUTES } from "@/constants/routes";
import type { ApiSuccessResponse } from "@/types";
import type {
    CreatePriceAlertDTO,
    DeletePriceAlertResponseDTO,
    GetPriceAlertsResponseDTO,
    PriceAlertDTO,
    PriceAlertResponseDTO,
    UpdatePriceAlertDTO,
} from "../types";

export const priceAlertService = {
    getAlerts: async (symbol?: string): Promise<PriceAlertDTO[]> => {
        const params = symbol ? { symbol: symbol.toUpperCase() } : undefined;
        const response = await apiClient.get<ApiSuccessResponse<GetPriceAlertsResponseDTO>>(
            API_ROUTES.ALERTS.ROOT,
            { params }
        );
        return response.data.data.alerts;
    },

    createAlert: async (payload: CreatePriceAlertDTO): Promise<PriceAlertDTO> => {
        const response = await apiClient.post<ApiSuccessResponse<PriceAlertResponseDTO>>(
            API_ROUTES.ALERTS.ROOT,
            payload
        );
        return response.data.data.alert;
    },

    updateAlert: async (
        alertId: string,
        payload: UpdatePriceAlertDTO
    ): Promise<PriceAlertDTO> => {
        const response = await apiClient.patch<ApiSuccessResponse<PriceAlertResponseDTO>>(
            API_ROUTES.ALERTS.BY_ID(alertId),
            payload
        );
        return response.data.data.alert;
    },

    deleteAlert: async (alertId: string): Promise<DeletePriceAlertResponseDTO> => {
        const response = await apiClient.delete<ApiSuccessResponse<DeletePriceAlertResponseDTO>>(
            API_ROUTES.ALERTS.BY_ID(alertId)
        );
        return response.data.data;
    },
};
