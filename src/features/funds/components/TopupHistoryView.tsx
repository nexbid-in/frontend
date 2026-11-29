import React, { useState } from "react";
import {
    PaginationBar,
    RefreshButton,
    SearchInput,
    SkeletonRows,
    Spinner,
} from "@/components/ui";
import { useCopyToClipboard } from "@/hooks";
import { useQuery } from "@tanstack/react-query";
import { fundsService } from "../services/fundsService";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { formatCurrencyINR, formatDateTimeINR } from "@/utils";
import type { PaymentOrderStatus } from "../types";

interface TopupHistoryViewProps {
    onClose?: () => void;
}

const STATUS_FILTERS: { label: string; value: PaymentOrderStatus | "ALL" }[] = [
    { label: "All Orders", value: "ALL" },
    { label: "Success", value: "SUCCESS" },
    { label: "Failed", value: "FAILED" },
    { label: "Pending", value: "PENDING" },
];

export const TopupHistoryView: React.FC<TopupHistoryViewProps> = ({ onClose }) => {
    const [selectedStatus, setSelectedStatus] = useState<PaymentOrderStatus | "ALL">("ALL");
    const [searchInput, setSearchInput] = useState<string>("");
    const [activeSearch, setActiveSearch] = useState<string>("");
    const [currentPage, setCurrentPage] = useState<number>(1);

    const { copiedKey: copiedId, copy: copyToClipboard } = useCopyToClipboard();

    const {
        data: historyData,
        isLoading,
        isFetching,
        error: queryError,
        refetch,
    } = useQuery({
        queryKey: QUERY_KEYS.wallet.topupHistory({
            page: currentPage,
            limit: 10,
            status: selectedStatus,
            search: activeSearch,
        }),
        queryFn: () =>
            fundsService.getTopupHistory({
                page: currentPage,
                limit: 10,
                status: selectedStatus,
                search: activeSearch.trim() || undefined,
            }),
    });

    const orders = historyData?.orders ?? [];
    const pagination = historyData?.pagination ?? {
        page: 1,
        limit: 10,
        totalOrders: 0,
        totalPages: 1,
    };
    const error = queryError instanceof Error ? queryError.message : null;

    const handleStatusChange = (status: PaymentOrderStatus | "ALL") => {
        setSelectedStatus(status);
        setCurrentPage(1);
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setActiveSearch(searchInput);
        setCurrentPage(1);
    };

    const handleClearSearch = () => {
        setSearchInput("");
        setActiveSearch("");
        setCurrentPage(1);
    };

    const handleRefresh = () => {
        refetch();
    };

    const handleCopy = (text: string, id: string) => {
        void copyToClipboard(text, id);
    };

    const renderStatusBadge = (status: PaymentOrderStatus) => {
        switch (status) {
            case "SUCCESS":
                return (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary-green bg-primary-green/10 px-2 py-0.5 rounded border border-primary-green/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary-green"></span>
                        Success
                    </span>
                );
            case "FAILED":
                return (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                        Failed
                    </span>
                );
            case "PENDING":
                return (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                        Pending
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-dash-text-muted bg-dash-card px-2 py-0.5 rounded border border-dash-border">
                        {status}
                    </span>
                );
        }
    };

    const startRecord = pagination.totalOrders === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
    const endRecord = Math.min(pagination.page * pagination.limit, pagination.totalOrders);

    return (
        <div className="flex flex-col flex-1 overflow-hidden">
            <div className="px-6 py-3 border-b border-dash-border bg-dash-panel-2/30 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
                <div className="flex flex-wrap items-center gap-1.5">
                    {STATUS_FILTERS.map((filter) => {
                        const isSelected = selectedStatus === filter.value;
                        return (
                            <button
                                key={filter.value}
                                type="button"
                                onClick={() => handleStatusChange(filter.value)}
                                className={`px-2.5 py-1 text-xs rounded transition-colors cursor-pointer ${
                                    isSelected
                                        ? "bg-primary-green border border-primary-green text-white font-medium shadow-xs"
                                        : "bg-dash-card border border-dash-border text-dash-text-muted hover:text-dash-text hover:border-dash-text-muted"
                                }`}
                            >
                                {filter.label}
                            </button>
                        );
                    })}
                </div>

                <div className="flex items-center gap-2">
                    <form onSubmit={handleSearchSubmit} className="min-w-[280px] sm:w-80">
                        <SearchInput
                            variant="dash"
                            inputSize="sm"
                            value={searchInput}
                            onChange={setSearchInput}
                            onClear={handleClearSearch}
                            placeholder="Search by Order ID or Payment ID..."
                            className="bg-dash-card font-sans"
                        />
                    </form>

                    <RefreshButton
                        variant="dash"
                        compact
                        isRefreshing={isFetching}
                        onClick={handleRefresh}
                        title="Refresh Top-up Orders"
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                {isLoading ? (
                    <SkeletonRows
                        rows={5}
                        rowHeightClassName="h-12"
                        columnWidths={["w-28", "w-36", "w-20", "w-24", "w-16"]}
                    />
                ) : error ? (
                    <div className="text-center py-12">
                        <svg
                            className="w-10 h-10 text-rose-400 mx-auto mb-2"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="1.5"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 7.5h.01"
                            />
                        </svg>
                        <p className="text-sm font-medium text-dash-text">{error}</p>
                        <button
                            type="button"
                            onClick={handleRefresh}
                            className="mt-3 px-3 py-1.5 text-xs font-medium rounded border border-dash-border text-dash-text hover:bg-dash-card transition-colors cursor-pointer"
                        >
                            Retry
                        </button>
                    </div>
                ) : orders.length === 0 ? (
                    <div className="text-center py-12">
                        <svg
                            className="w-12 h-12 text-dash-text-muted/40 mx-auto mb-3"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="1.5"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-6.75 4.5h16.5a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5H3.75A2.25 2.25 0 0 0 1.5 6.75v10.5a2.25 2.25 0 0 0 2.25 2.25Z"
                            />
                        </svg>
                        <p className="text-sm font-medium text-dash-text">No Top-up Orders Found</p>
                        <p className="text-xs text-dash-text-muted mt-1 max-w-sm mx-auto">
                            {activeSearch || selectedStatus !== "ALL"
                                ? "No orders match your filter criteria. Try resetting status or clearing search."
                                : "You haven't initiated any virtual margin top-ups yet. Deposit funds to start trading."}
                        </p>
                        {(activeSearch || selectedStatus !== "ALL") && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedStatus("ALL");
                                    handleClearSearch();
                                }}
                                className="mt-3 text-xs text-primary-green hover:underline cursor-pointer"
                            >
                                Clear all filters
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-dash-border text-dash-text-muted uppercase text-[10px] tracking-wider bg-dash-panel-2/30">
                                    <th className="px-5 py-3 font-semibold">Date & Time</th>
                                    <th className="px-5 py-3 font-semibold">Gateway References</th>
                                    <th className="px-5 py-3 font-semibold text-right">Real Amount</th>
                                    <th className="px-5 py-3 font-semibold text-right">Virtual Credits</th>
                                    <th className="px-5 py-3 font-semibold text-center">Status</th>
                                    <th className="px-5 py-3 font-semibold">Audit Remarks</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-dash-border">
                                {orders.map((order) => {
                                    const isSuccess = order.status === "SUCCESS";
                                    const isFailed = order.status === "FAILED";

                                    return (
                                        <tr key={order.id} className="hover:bg-dash-panel-2/50 transition-colors">
                                            <td className="px-5 py-3.5 text-dash-text whitespace-nowrap">
                                                {formatDateTimeINR(order.createdAt)}
                                            </td>

                                            <td className="px-5 py-3.5 whitespace-nowrap min-w-[240px]">
                                                <div className="flex flex-col gap-0.5">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-mono text-[11px] text-dash-text font-medium">
                                                            {order.orderId}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopy(order.orderId, `${order.id}-order`)}
                                                            className="text-dash-text-muted hover:text-dash-text transition-colors p-0.5 rounded cursor-pointer"
                                                            title="Copy Order ID"
                                                        >
                                                            {copiedId === `${order.id}-order` ? (
                                                                <svg className="w-3 h-3 text-primary-green" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                                                                    <polyline points="20 6 9 17 4 12" />
                                                                </svg>
                                                            ) : (
                                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                                                                    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                                                                    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                                                                </svg>
                                                            )}
                                                        </button>
                                                    </div>

                                                    {order.paymentId ? (
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="font-mono text-[10px] text-dash-text-muted">
                                                                Pay ID: {order.paymentId}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCopy(order.paymentId!, `${order.id}-pay`)}
                                                                className="text-dash-text-muted hover:text-dash-text transition-colors p-0.5 rounded cursor-pointer"
                                                                title="Copy Payment ID"
                                                            >
                                                                {copiedId === `${order.id}-pay` ? (
                                                                    <svg className="w-2.5 h-2.5 text-primary-green" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                                                                        <polyline points="20 6 9 17 4 12" />
                                                                    </svg>
                                                                ) : (
                                                                    <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                                                                        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                                                                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                                                                    </svg>
                                                                )}
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className="font-mono text-[10px] text-dash-text-muted/60">
                                                            Pay ID: None (Aborted before gateway attempt)
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            <td className="px-5 py-3.5 font-mono font-medium text-right text-dash-text whitespace-nowrap">
                                                {formatCurrencyINR(order.realAmount)}
                                            </td>

                                            <td className="px-5 py-3.5 font-mono font-semibold text-right whitespace-nowrap">
                                                <span className={isSuccess ? "text-primary-green" : "text-dash-text-muted"}>
                                                    +{formatCurrencyINR(order.virtualAmount)} V-INR
                                                </span>
                                            </td>

                                            <td className="px-5 py-3.5 text-center whitespace-nowrap">
                                                {renderStatusBadge(order.status)}
                                            </td>

                                            <td className="px-5 py-3.5 text-dash-text-muted whitespace-nowrap text-[11px]">
                                                {isSuccess ? (
                                                    <span className="text-primary-green/90 font-medium flex items-center gap-1">
                                                        <svg className="w-3 h-3 text-primary-green" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                                                        </svg>
                                                        Credited to Margin
                                                    </span>
                                                ) : isFailed ? (
                                                    <span className="text-rose-400/90 font-medium flex items-center gap-1">
                                                        <svg className="w-3 h-3 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                                                            <circle cx="12" cy="12" r="10" />
                                                            <line x1="15" y1="9" x2="9" y2="15" />
                                                            <line x1="9" y1="9" x2="15" y2="15" />
                                                        </svg>
                                                        Bank declined / cancelled
                                                    </span>
                                                ) : (
                                                    <span className="text-amber-400/90 font-medium flex items-center gap-1">
                                                        <Spinner size="xs" className="text-amber-400" />
                                                        Awaiting verification
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <PaginationBar
                variant="dash"
                page={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={setCurrentPage}
                isLoading={isLoading}
                hideControlsOnSinglePage
                className="bg-dash-panel-2/50"
                summary={
                    <span>
                        {pagination.totalOrders > 0
                            ? `Showing ${startRecord}-${endRecord} of ${pagination.totalOrders} order(s)`
                            : "0 top-up orders"}
                    </span>
                }
                rightAction={
                    onClose ? (
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-1.5 text-xs font-medium rounded-md border border-dash-border text-dash-text hover:bg-dash-card transition-colors cursor-pointer"
                        >
                            Close
                        </button>
                    ) : undefined
                }
            />
        </div>
    );
};
