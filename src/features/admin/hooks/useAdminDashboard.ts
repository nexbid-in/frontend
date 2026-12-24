import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { adminService } from "../services/adminService";
import type { AdminDashboardRange } from "../types";

export function useAdminDashboardQuery(range: AdminDashboardRange) {
    return useQuery({
        queryKey: QUERY_KEYS.admin.dashboard(range),
        queryFn: () => adminService.getDashboard(range),
        placeholderData: keepPreviousData,
        refetchInterval: 30000,
    });
}
