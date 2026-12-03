import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { adminService } from "../services/adminService";
import type { AdminPaymentsQueryDTO, AdminWalletsQueryDTO } from "../types";

export function useAdminFundsMetricsQuery() {
    return useQuery({
        queryKey: QUERY_KEYS.admin.fundsMetrics(),
        queryFn: () => adminService.getFundsMetrics(),
        refetchInterval: 15000,
    });
}

export function useAdminFundsPaymentsQuery(query: AdminPaymentsQueryDTO) {
    return useQuery({
        queryKey: QUERY_KEYS.admin.fundsPayments(query),
        queryFn: () => adminService.getFundsPayments(query),
        placeholderData: keepPreviousData,
    });
}

export function useAdminFundsWalletsQuery(query: AdminWalletsQueryDTO) {
    return useQuery({
        queryKey: QUERY_KEYS.admin.fundsWallets(query),
        queryFn: () => adminService.getFundsWallets(query),
        placeholderData: keepPreviousData,
    });
}

export function useReconcilePaymentMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (paymentOrderId: string) => adminService.reconcileFundsPayment(paymentOrderId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.all });
        },
    });
}

export function useUpdateWalletStatusMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ userId, status }: { userId: string; status: "ACTIVE" | "FROZEN" }) =>
            adminService.updateWalletStatus(userId, status),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.all });
        },
    });
}
