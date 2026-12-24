import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";
import { priceAlertService } from "../services/priceAlertService";
import type { CreatePriceAlertDTO, UpdatePriceAlertDTO } from "../types";

function extractAlertErrorMessage(error: unknown, fallback: string): string {
    if (error && typeof error === "object") {
        const maybeResponse = (error as { response?: { data?: { message?: string } } }).response;
        if (maybeResponse?.data?.message) {
            return maybeResponse.data.message;
        }
    }
    if (error instanceof Error && error.message) {
        return error.message;
    }
    return fallback;
}

export function usePriceAlertsQuery(symbol?: string) {
    const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

    return useQuery({
        queryKey: QUERY_KEYS.alerts.list(symbol),
        queryFn: () => priceAlertService.getAlerts(symbol),
        enabled: isAuthenticated,
        staleTime: 1000 * 60,
        refetchOnWindowFocus: false,
    });
}

export function useCreatePriceAlertMutation() {
    const queryClient = useQueryClient();
    const dispatch = useAppDispatch();

    return useMutation({
        mutationFn: (payload: CreatePriceAlertDTO) => priceAlertService.createAlert(payload),
        onSuccess: (alert) => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.alerts.all });
            dispatch(
                showToast({
                    type: "success",
                    title: "Price Alert Set",
                    message: `${alert.symbol} at ₹${alert.targetPrice.toFixed(2)}`,
                })
            );
        },
        onError: (error) => {
            dispatch(
                showToast({
                    type: "error",
                    title: "Could Not Set Alert",
                    message: extractAlertErrorMessage(error, "Failed to create price alert."),
                })
            );
        },
    });
}

export function useUpdatePriceAlertMutation() {
    const queryClient = useQueryClient();
    const dispatch = useAppDispatch();

    return useMutation({
        mutationFn: ({
            alertId,
            payload,
        }: {
            alertId: string;
            payload: UpdatePriceAlertDTO;
        }) => priceAlertService.updateAlert(alertId, payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.alerts.all });
        },
        onError: (error) => {
            dispatch(
                showToast({
                    type: "error",
                    title: "Update Failed",
                    message: extractAlertErrorMessage(error, "Failed to update price alert."),
                })
            );
        },
    });
}

export function useDeletePriceAlertMutation() {
    const queryClient = useQueryClient();
    const dispatch = useAppDispatch();

    return useMutation({
        mutationFn: (alertId: string) => priceAlertService.deleteAlert(alertId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.alerts.all });
        },
        onError: (error) => {
            dispatch(
                showToast({
                    type: "error",
                    title: "Delete Failed",
                    message: extractAlertErrorMessage(error, "Failed to delete price alert."),
                })
            );
        },
    });
}
