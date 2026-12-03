import { useState } from "react";
import { useDebouncedValue } from "@/hooks";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";
import { ConfirmModal, RefreshButton } from "@/components/ui";
import { useMarketStatusQuery } from "@/features/trading";
import {
    useAdminStocksQuery,
    useCreateStockMutation,
    useUpdateStockMutation,
    useUpdateStockStatusMutation,
    useDeleteStockMutation,
} from "../hooks/useAdminStocks";
import { AdminDataTableCard } from "../components/AdminDataTableCard";
import { AdminStockMetricsCards } from "../components/AdminStockMetricsCards";
import { AdminStockModal } from "../components/AdminStockModal";
import { AdminStockRow } from "../components/AdminStockRow";
import {
    AdminStocksFilterBar,
    type StockStatusFilter,
    type StockTradableFilter,
    type StockTypeFilter,
} from "../components/AdminStocksFilterBar";
import type {
    AdminStockItem,
    AdminStocksQuery,
    CreateStockInput,
    UpdateStockInput,
} from "../types";

export function AdminStocksPage() {
    const dispatch = useAppDispatch();

    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebouncedValue(searchQuery, 300, { flushEmptyString: true });
    const [typeFilter, setTypeFilter] = useState<StockTypeFilter>("ALL");
    const [statusFilter, setStatusFilter] = useState<StockStatusFilter>("ALL");
    const [tradableFilter, setTradableFilter] = useState<StockTradableFilter>("ALL");
    const [page, setPage] = useState(1);
    const limit = 20;

    const [modalState, setModalState] = useState<{
        isOpen: boolean;
        mode: "create" | "edit";
        stock?: AdminStockItem | null;
    }>({
        isOpen: false,
        mode: "create",
        stock: null,
    });
    const [deleteModalStock, setDeleteModalStock] = useState<AdminStockItem | null>(null);
    const [pendingStatusToggle, setPendingStatusToggle] = useState<{
        stock: AdminStockItem;
        field: "active" | "tradable";
        nextValue: boolean;
    } | null>(null);

    const queryParams: AdminStocksQuery = {
        page,
        limit,
        query: debouncedSearch || undefined,
        type: typeFilter !== "ALL" ? typeFilter : undefined,
        isActive:
            statusFilter === "ACTIVE"
                ? true
                : statusFilter === "INACTIVE"
                ? false
                : undefined,
        isTradable:
            tradableFilter === "TRADABLE"
                ? true
                : tradableFilter === "VIEW_ONLY"
                ? false
                : undefined,
    };

    const {
        data: stocksData,
        isLoading,
        isFetching,
        error: queryError,
        refetch,
    } = useAdminStocksQuery(queryParams);
    const { data: marketStatus } = useMarketStatusQuery();
    const isMarketActiveBlocked = Boolean(
        marketStatus?.enforceMarketHours && marketStatus?.isOpen
    );

    const stocks = stocksData?.stocks ?? [];
    const pagination = stocksData?.pagination;
    const metrics = stocksData?.metrics;
    const totalStocks = pagination?.totalStocks ?? 0;
    const totalPages = pagination?.totalPages ?? 1;

    const createMutation = useCreateStockMutation({
        onSuccess: (newStock) => {
            setModalState({ isOpen: false, mode: "create", stock: null });
            dispatch(
                showToast({
                    title: "Instrument Registered",
                    message: `Successfully created ${newStock.symbol} (${newStock.name}) in the instrument master.`,
                    type: "success",
                    duration: 5000,
                })
            );
        },
        onError: (err) => {
            dispatch(
                showToast({
                    title: "Failed to Register Instrument",
                    message: err.message || "An unexpected error occurred while creating instrument.",
                    type: "error",
                    duration: 5000,
                })
            );
        },
    });

    const updateMetadataMutation = useUpdateStockMutation();
    const updateStatusMutation = useUpdateStockStatusMutation();

    const deleteMutation = useDeleteStockMutation({
        onSuccess: () => {
            const deletedSymbol = deleteModalStock?.symbol ?? "Instrument";
            setDeleteModalStock(null);
            dispatch(
                showToast({
                    title: "Instrument Deleted",
                    message: `${deletedSymbol} has been removed from the instrument master.`,
                    type: "success",
                    duration: 5000,
                })
            );
        },
        onError: (err) => {
            setDeleteModalStock(null);
            dispatch(
                showToast({
                    title: "Cannot Delete Instrument",
                    message:
                        err.message ||
                        "Cannot delete instrument with associated orders or trades. Deactivate it instead.",
                    type: "error",
                    duration: 5000,
                })
            );
        },
    });

    const handleResetFilters = () => {
        setSearchQuery("");
        setTypeFilter("ALL");
        setStatusFilter("ALL");
        setTradableFilter("ALL");
        setPage(1);
    };

    const hasActiveFilters = Boolean(
        debouncedSearch ||
            typeFilter !== "ALL" ||
            statusFilter !== "ALL" ||
            tradableFilter !== "ALL"
    );

    const executeToggleActive = async (stock: AdminStockItem, nextActive: boolean) => {
        if (isMarketActiveBlocked) return;
        try {
            // Deactivating forces isTradable=false; activating an EQUITY defaults isTradable=true
            const nextTradable = stock.type === "INDEX" ? false : nextActive;
            const updated = await updateStatusMutation.mutateAsync({
                stockId: stock.id,
                payload: {
                    isActive: nextActive,
                    isTradable: nextTradable,
                },
            });
            dispatch(
                showToast({
                    title: "Status Updated",
                    message: `${updated.symbol} is now ${updated.isActive ? "Active" : "Inactive"}${
                        updated.type === "EQUITY"
                            ? ` (${updated.isTradable ? "Tradable" : "Not Tradable"})`
                            : ""
                    }.`,
                    type: "success",
                    duration: 5000,
                })
            );
        } catch (err: unknown) {
            dispatch(
                showToast({
                    title: "Status Update Failed",
                    message: err instanceof Error ? err.message : "Failed to toggle active status",
                    type: "error",
                    duration: 5000,
                })
            );
        }
    };

    const executeToggleTradable = async (stock: AdminStockItem, nextTradable: boolean) => {
        if (stock.type === "INDEX" || !stock.isActive) return;
        try {
            const updated = await updateStatusMutation.mutateAsync({
                stockId: stock.id,
                payload: {
                    isActive: stock.isActive,
                    isTradable: nextTradable,
                },
            });
            dispatch(
                showToast({
                    title: "Trading Status Updated",
                    message: `${updated.symbol} is now ${updated.isTradable ? "Tradable" : "View-Only"}.`,
                    type: "success",
                    duration: 5000,
                })
            );
        } catch (err: unknown) {
            dispatch(
                showToast({
                    title: "Trading Status Update Failed",
                    message: err instanceof Error ? err.message : "Failed to toggle trading status",
                    type: "error",
                    duration: 5000,
                })
            );
        }
    };

    const handleToggleActive = (stock: AdminStockItem, nextActive: boolean) => {
        if (isMarketActiveBlocked) return;
        setPendingStatusToggle({ stock, field: "active", nextValue: nextActive });
    };

    const handleToggleTradable = (stock: AdminStockItem, nextTradable: boolean) => {
        if (stock.type === "INDEX" || !stock.isActive) return;
        setPendingStatusToggle({ stock, field: "tradable", nextValue: nextTradable });
    };

    const handleConfirmStatusToggle = async () => {
        if (!pendingStatusToggle || updateStatusMutation.isPending) return;
        const { stock, field, nextValue } = pendingStatusToggle;
        setPendingStatusToggle(null);
        if (field === "active") {
            await executeToggleActive(stock, nextValue);
        } else {
            await executeToggleTradable(stock, nextValue);
        }
    };

    const handleCreateInstrument = async (payload: CreateStockInput) => {
        await createMutation.mutateAsync(payload);
    };

    const handleUpdateInstrument = async (
        stockId: string,
        metadataPayload: UpdateStockInput,
        statusPayload: { isActive: boolean; isTradable: boolean }
    ) => {
        try {
            await updateMetadataMutation.mutateAsync({
                stockId,
                payload: metadataPayload,
            });

            const existing = modalState.stock;
            if (
                existing &&
                (existing.isActive !== statusPayload.isActive ||
                    existing.isTradable !== statusPayload.isTradable)
            ) {
                await updateStatusMutation.mutateAsync({
                    stockId,
                    payload: statusPayload,
                });
            }

            setModalState({ isOpen: false, mode: "edit", stock: null });
            dispatch(
                showToast({
                    title: "Instrument Updated",
                    message: `Successfully updated metadata for ${existing?.symbol || "instrument"}.`,
                    type: "success",
                    duration: 5000,
                })
            );
        } catch (err: unknown) {
            dispatch(
                showToast({
                    title: "Update Failed",
                    message: err instanceof Error ? err.message : "Failed to update instrument",
                    type: "error",
                    duration: 5000,
                })
            );
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteModalStock) return;
        await deleteMutation.mutateAsync(deleteModalStock.id);
    };

    return (
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            <AdminStockMetricsCards metrics={metrics} stocks={stocks} isLoading={isLoading} />

            <AdminDataTableCard
                title="Platform Instrument Directory"
                subtitle="Real-time catalog and administrative oversight of all tradeable instruments."
                isFetching={isFetching}
                isLoading={isLoading}
                hasData={stocks.length > 0}
                errorMessage={
                    queryError
                        ? queryError instanceof Error
                            ? queryError.message
                            : "Failed to load instruments"
                        : null
                }
                onRetry={() => refetch()}
                loadingLabel="Loading instruments..."
                emptyIcon={
                    <svg className="w-8 h-8 opacity-40 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <rect x="3" y="12" width="4" height="8" rx="1" strokeWidth="1.5" />
                        <rect x="10" y="8" width="4" height="12" rx="1" strokeWidth="1.5" />
                        <rect x="17" y="4" width="4" height="16" rx="1" strokeWidth="1.5" />
                    </svg>
                }
                emptyTitle="No instruments found"
                emptyDescription="Try adjusting your search or filters."
                emptyActionLabel={hasActiveFilters ? "Clear Filters" : undefined}
                onEmptyAction={hasActiveFilters ? handleResetFilters : undefined}
                page={page}
                totalPages={totalPages}
                totalItems={totalStocks}
                pageSize={limit}
                itemCount={stocks.length}
                itemLabel="instruments"
                onPageChange={setPage}
                paginationClassName="bg-card"
                headerActions={
                    <>
                        <RefreshButton
                            variant="admin"
                            isRefreshing={isFetching}
                            onClick={() => refetch()}
                            disabled={false}
                            label="Refresh"
                            title="Refresh instrument directory"
                        />

                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-panel-2 border border-border-muted text-xs text-text-secondary font-medium">
                            <strong className="font-semibold text-text-primary">{totalStocks}</strong> Total Instruments
                        </div>

                        <button
                            type="button"
                            onClick={() => setModalState({ isOpen: true, mode: "create", stock: null })}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-all shadow-sm shadow-primary-green/10 cursor-pointer"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                            </svg>
                            <span>Add Instrument</span>
                        </button>
                    </>
                }
                filters={
                    <AdminStocksFilterBar
                        searchQuery={searchQuery}
                        typeFilter={typeFilter}
                        statusFilter={statusFilter}
                        tradableFilter={tradableFilter}
                        hasActiveFilters={hasActiveFilters}
                        onSearchChange={(val) => {
                            setSearchQuery(val);
                            setPage(1);
                        }}
                        onTypeChange={(val) => {
                            setTypeFilter(val);
                            setPage(1);
                        }}
                        onStatusChange={(val) => {
                            setStatusFilter(val);
                            setPage(1);
                        }}
                        onTradableChange={(val) => {
                            setTradableFilter(val);
                            setPage(1);
                        }}
                        onReset={handleResetFilters}
                    />
                }
            >
                <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-panel-2 border-b border-border-muted shadow-xs">
                        <tr className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                            <th className="py-3 px-4 bg-panel-2">Symbol & Exchange</th>
                            <th className="py-3 px-4 bg-panel-2">Instrument Name</th>
                            <th className="py-3 px-4 bg-panel-2">Type</th>
                            <th className="py-3 px-4 bg-panel-2">Sector</th>
                            <th className="py-3 px-4 bg-panel-2">Feed Ticker</th>
                            <th className="py-3 px-4 bg-panel-2 text-center">Active</th>
                            <th className="py-3 px-4 bg-panel-2 text-center">Tradable</th>
                            <th className="py-3 px-4 bg-panel-2 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="text-xs divide-y divide-border-muted/60">
                        {stocks.map((stock) => (
                            <AdminStockRow
                                key={stock.id}
                                stock={stock}
                                isMarketOpenBlocked={isMarketActiveBlocked}
                                onToggleActive={handleToggleActive}
                                onToggleTradable={handleToggleTradable}
                                onEdit={(s) =>
                                    setModalState({ isOpen: true, mode: "edit", stock: s })
                                }
                                onDelete={setDeleteModalStock}
                            />
                        ))}
                    </tbody>
                </table>
            </AdminDataTableCard>

            <AdminStockModal
                key={modalState.isOpen ? `${modalState.mode}-${modalState.stock?.id ?? "new"}` : "closed"}
                isOpen={modalState.isOpen}
                mode={modalState.mode}
                stock={modalState.stock}
                isMarketOpenBlocked={isMarketActiveBlocked}
                isSubmitting={
                    createMutation.isPending ||
                    updateMetadataMutation.isPending ||
                    updateStatusMutation.isPending
                }
                onClose={() => setModalState({ isOpen: false, mode: "create", stock: null })}
                onSubmitCreate={handleCreateInstrument}
                onSubmitUpdate={handleUpdateInstrument}
            />

            <ConfirmModal
                isOpen={Boolean(deleteModalStock)}
                title="Delete Instrument"
                message={
                    deleteModalStock ? (
                        <div className="space-y-2 text-xs">
                            <p>
                                Are you sure you want to permanently delete instrument{" "}
                                <strong className="font-mono text-text-primary">
                                    {deleteModalStock.symbol}
                                </strong>{" "}
                                ({deleteModalStock.name})?
                            </p>
                            <p className="text-text-secondary">
                                This will remove the instrument from the catalog. Instruments with existing orders cannot be deleted and must be deactivated instead.
                            </p>
                        </div>
                    ) : null
                }
                confirmText={deleteMutation.isPending ? "Deleting..." : "Delete Instrument"}
                confirmButtonVariant="danger"
                onConfirm={handleConfirmDelete}
                onCancel={() => setDeleteModalStock(null)}
            />

            <ConfirmModal
                isOpen={Boolean(pendingStatusToggle)}
                title={
                    pendingStatusToggle?.field === "active"
                        ? pendingStatusToggle.nextValue
                            ? "Activate Instrument"
                            : "Deactivate Instrument"
                        : pendingStatusToggle?.nextValue
                        ? "Enable Trading"
                        : "Disable Trading"
                }
                message={
                    pendingStatusToggle ? (
                        <div className="space-y-2 text-xs">
                            <p>
                                Are you sure you want to{" "}
                                {pendingStatusToggle.field === "active"
                                    ? pendingStatusToggle.nextValue
                                        ? "activate"
                                        : "deactivate"
                                    : pendingStatusToggle.nextValue
                                    ? "enable trading for"
                                    : "disable trading for"}{" "}
                                <strong className="font-mono text-text-primary">
                                    {pendingStatusToggle.stock.symbol}
                                </strong>
                                ?
                            </p>
                            <p className="text-text-secondary">
                                {pendingStatusToggle.field === "active"
                                    ? pendingStatusToggle.nextValue
                                        ? pendingStatusToggle.stock.type === "EQUITY"
                                            ? "This will restore search/chart visibility and enable trading."
                                            : "This will restore search and chart visibility."
                                        : "This will hide the instrument from search, disable trading, and cancel any pending Limit/AMO orders."
                                    : pendingStatusToggle.nextValue
                                    ? "Users will be able to place Buy and Sell orders for this instrument."
                                    : "Users will not be able to place Buy or Sell orders, while chart and overview remain accessible."}
                            </p>
                        </div>
                    ) : null
                }
                confirmText={
                    pendingStatusToggle?.field === "active"
                        ? pendingStatusToggle.nextValue
                            ? "Activate"
                            : "Deactivate"
                        : pendingStatusToggle?.nextValue
                        ? "Enable Trading"
                        : "Disable Trading"
                }
                confirmButtonVariant={pendingStatusToggle?.nextValue ? "success" : "danger"}
                onConfirm={() => void handleConfirmStatusToggle()}
                onCancel={() => setPendingStatusToggle(null)}
            />
        </main>
    );
}
