import { useState } from "react";
import { useDebouncedValue } from "@/hooks";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";
import { ConfirmModal, RefreshButton, SearchInput } from "@/components/ui";
import { formatINR } from "@/utils";
import {
    useAdminOrdersQuery,
    useAdminOrderMetricsQuery,
    useAdminCancelOrderMutation,
} from "../hooks/useAdminOrders";
import { AdminDataTableCard } from "../components/AdminDataTableCard";
import { AdminOrderMetricsCards } from "../components/AdminOrderMetricsCards";
import { AdminOrderDetailsDrawer } from "../components/AdminOrderDetailsDrawer";
import { AdminOrderRow } from "../components/AdminOrderRow";
import {
    AdminOrdersFilterBar,
    type AdminOrdersFilterState,
} from "../components/AdminOrdersFilterBar";
import type {
    AdminOrderListItemDTO,
    AdminOrdersQueryDTO,
} from "../types";

const INITIAL_FILTERS: AdminOrdersFilterState = {
    status: "ALL",
    side: "ALL",
    product: "ALL",
    amo: "ALL",
    startDate: "",
    endDate: "",
};

export function AdminOrdersPage() {
    const dispatch = useAppDispatch();

    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebouncedValue(searchQuery, 300, { flushEmptyString: true });
    const [filterForm, setFilterForm] = useState<AdminOrdersFilterState>(INITIAL_FILTERS);
    const [appliedFilters, setAppliedFilters] = useState<AdminOrdersFilterState>(INITIAL_FILTERS);
    const [page, setPage] = useState(1);
    const limit = 20;

    const [inspectedOrder, setInspectedOrder] = useState<AdminOrderListItemDTO | null>(null);
    const [cancelModalOrder, setCancelModalOrder] = useState<AdminOrderListItemDTO | null>(null);

    const queryParams: AdminOrdersQueryDTO = {
        page,
        limit,
        search: debouncedSearch || undefined,
        status: appliedFilters.status !== "ALL" ? appliedFilters.status : undefined,
        side: appliedFilters.side !== "ALL" ? appliedFilters.side : undefined,
        productType: appliedFilters.product !== "ALL" ? appliedFilters.product : undefined,
        isAmo:
            appliedFilters.amo === "AMO_ONLY"
                ? true
                : appliedFilters.amo === "REGULAR_ONLY"
                ? false
                : undefined,
        startDate: appliedFilters.startDate || undefined,
        endDate: appliedFilters.endDate || undefined,
    };

    const {
        data: ordersData,
        isLoading: isOrdersLoading,
        isFetching: isOrdersFetching,
        error: ordersError,
        refetch: refetchOrders,
    } = useAdminOrdersQuery(queryParams);

    const {
        data: metricsData,
        isLoading: isMetricsLoading,
        refetch: refetchMetrics,
    } = useAdminOrderMetricsQuery();

    const cancelMutation = useAdminCancelOrderMutation();

    const orders = ordersData?.orders ?? [];
    const pagination = ordersData?.pagination;
    const totalOrders = pagination?.totalOrders ?? 0;
    const totalPages = pagination?.totalPages ?? 1;

    const handleApplyFilters = () => {
        setAppliedFilters({ ...filterForm });
        setPage(1);
    };

    const handleResetFilters = () => {
        setSearchQuery("");
        setFilterForm(INITIAL_FILTERS);
        setAppliedFilters(INITIAL_FILTERS);
        setPage(1);
    };

    const hasActiveFilters = Boolean(
        searchQuery ||
            debouncedSearch ||
            appliedFilters.status !== "ALL" ||
            appliedFilters.side !== "ALL" ||
            appliedFilters.product !== "ALL" ||
            appliedFilters.amo !== "ALL" ||
            appliedFilters.startDate ||
            appliedFilters.endDate
    );

    const handleConfirmCancelOrder = async () => {
        if (!cancelModalOrder) return;
        const targetOrder = cancelModalOrder;
        setCancelModalOrder(null);

        try {
            await cancelMutation.mutateAsync(targetOrder.id);
            dispatch(
                showToast({
                    title: "Order Cancelled",
                    message: `Order #${targetOrder.id.slice(0, 8)} for ${targetOrder.symbol} has been safely cancelled and margin refunded.`,
                    type: "success",
                    duration: 6000,
                })
            );
            if (inspectedOrder?.id === targetOrder.id) {
                setInspectedOrder((prev) => (prev ? { ...prev, status: "CANCELLED" } : null));
            }
        } catch (err) {
            dispatch(
                showToast({
                    title: "Failed to Cancel Order",
                    message:
                        err instanceof Error
                            ? err.message
                            : "An error occurred while cancelling the order.",
                    type: "error",
                    duration: 6000,
                })
            );
        }
    };

    return (
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            <AdminOrderMetricsCards metrics={metricsData} isLoading={isMetricsLoading} />

            <AdminOrdersFilterBar
                filters={filterForm}
                onChange={setFilterForm}
                onSubmit={handleApplyFilters}
                isLoading={isOrdersLoading}
            />

            <AdminDataTableCard
                title="Platform Order Book"
                subtitle="Real-time monitoring and administrative oversight of all paper orders."
                isFetching={isOrdersFetching}
                isLoading={isOrdersLoading}
                hasData={orders.length > 0}
                errorMessage={
                    ordersError
                        ? ordersError instanceof Error
                            ? ordersError.message
                            : "Failed to load orders"
                        : null
                }
                onRetry={() => refetchOrders()}
                loadingLabel="Loading orders..."
                emptyIcon={
                    <svg className="w-8 h-8 opacity-40 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                }
                emptyTitle="No orders found"
                emptyDescription="Try adjusting your filters or date range."
                emptyActionLabel={hasActiveFilters ? "Reset Filters" : undefined}
                onEmptyAction={hasActiveFilters ? handleResetFilters : undefined}
                page={page}
                totalPages={totalPages}
                totalItems={totalOrders}
                pageSize={limit}
                itemCount={orders.length}
                itemLabel="orders"
                onPageChange={setPage}
                headerActions={
                    <>
                        <RefreshButton
                            variant="admin"
                            isRefreshing={isOrdersFetching}
                            onClick={() => {
                                refetchOrders();
                                refetchMetrics();
                            }}
                            disabled={false}
                            label="Refresh"
                            title="Refresh order feed"
                        />

                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-panel-2 border border-border-muted text-xs text-text-secondary font-medium">
                            <strong className="font-semibold text-text-primary">{totalOrders}</strong> Total Orders
                        </div>
                    </>
                }
                filters={
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                        <SearchInput
                            variant="admin"
                            inputSize="md"
                            value={searchQuery}
                            onChange={(val) => {
                                setSearchQuery(val);
                                setPage(1);
                            }}
                            placeholder="Search order ID, symbol, user ID..."
                            containerClassName="w-full sm:w-80"
                        />

                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="text-xs text-text-secondary hover:text-primary-green transition-colors flex items-center gap-1 self-start sm:self-auto cursor-pointer"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                                <span>Clear Filters</span>
                            </button>
                        )}
                    </div>
                }
            >
                <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-panel-2 border-b border-border-muted shadow-xs">
                        <tr className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                            <th className="py-3 px-4 bg-panel-2">Order ID & Time</th>
                            <th className="py-3 px-4 bg-panel-2">User ID</th>
                            <th className="py-3 px-4 bg-panel-2">Instrument</th>
                            <th className="py-3 px-4 bg-panel-2">Type / Side</th>
                            <th className="py-3 px-4 bg-panel-2">Qty & Price</th>
                            <th className="py-3 px-4 bg-panel-2">Margin</th>
                            <th className="py-3 px-4 bg-panel-2">Status</th>
                            <th className="py-3 px-4 bg-panel-2 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="text-xs divide-y divide-border-muted/60">
                        {orders.map((order) => (
                            <AdminOrderRow
                                key={order.id}
                                order={order}
                                onInspect={setInspectedOrder}
                                onRequestCancel={setCancelModalOrder}
                            />
                        ))}
                    </tbody>
                </table>
            </AdminDataTableCard>

            <AdminOrderDetailsDrawer
                orderItem={inspectedOrder}
                onClose={() => setInspectedOrder(null)}
                onRequestCancel={setCancelModalOrder}
            />

            <ConfirmModal
                isOpen={Boolean(cancelModalOrder)}
                title="Cancel Order (Admin Override)"
                message={
                    cancelModalOrder ? (
                        <div className="space-y-2 text-xs">
                            <p>
                                Are you sure you want to administratively cancel Order{" "}
                                <strong className="font-mono text-text-primary">
                                    #{cancelModalOrder.id.slice(0, 8)}
                                </strong>{" "}
                                for{" "}
                                <strong className="text-text-primary">{cancelModalOrder.symbol}</strong>?
                            </p>
                            <p className="text-text-secondary">
                                This will remove the order from the matching engine order book and release{" "}
                                <strong className="text-primary-green">
                                    ₹{formatINR(cancelModalOrder.blockedMargin)}
                                </strong>{" "}
                                blocked margin back to user{" "}
                                <strong className="text-text-primary">
                                    {cancelModalOrder.user.firstName} {cancelModalOrder.user.lastName} ({cancelModalOrder.user.id})
                                </strong>.
                            </p>
                        </div>
                    ) : null
                }
                confirmText={cancelMutation.isPending ? "Cancelling..." : "Confirm Cancellation"}
                confirmButtonVariant="danger"
                onConfirm={handleConfirmCancelOrder}
                onCancel={() => setCancelModalOrder(null)}
            />
        </main>
    );
}
