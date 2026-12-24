import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { adminService } from "../services/adminService";
import type {
    AdminCurrencyRateResponseDTO,
    AdminPaymentsQueryDTO,
    AdminWalletsQueryDTO,
    UpdateCurrencyRateInputDTO,
} from "../types";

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

export function useAdminFundsCurrencyRateQuery(page: number, limit: number = 20) {
    return useQuery({
        queryKey: QUERY_KEYS.admin.fundsCurrencyRate({ page, limit }),
        queryFn: () => adminService.getFundsCurrencyRate(page, limit),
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

export function useUpdateCurrencyRateMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: UpdateCurrencyRateInputDTO) =>
            adminService.updateFundsCurrencyRate(payload),
        onSuccess: (result) => {
            queryClient.setQueriesData<AdminCurrencyRateResponseDTO>(
                { queryKey: ["admin", "funds", "currency-rate"] },
                (existing) => {
                    if (!existing) return existing;
                    const deduped = existing.history.filter(
                        (item) => item.id !== result.historyEntry.id
                    );
                    const isFirstPage = (existing.pagination?.page ?? 1) === 1;
                    const limit = existing.pagination?.limit ?? 20;
                    const nextHistory = isFirstPage
                        ? [result.historyEntry, ...deduped].slice(0, limit)
                        : existing.history;
                    const nextTotal = (existing.pagination?.total ?? existing.history.length) + 1;

                    return {
                        ...existing,
                        currentRate: result.currentRate,
                        defaultRate: result.defaultRate,
                        isCustomized: result.isCustomized,
                        updatedAt: result.updatedAt,
                        updatedBy: result.updatedBy,
                        history: nextHistory,
                        pagination: {
                            ...existing.pagination,
                            total: nextTotal,
                            totalPages: Math.max(1, Math.ceil(nextTotal / limit)),
                        },
                    };
                }
            );
            queryClient.invalidateQueries({ queryKey: ["admin", "funds", "currency-rate"] });
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.wallet.all });
        },
    });
}
