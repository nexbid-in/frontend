import React from "react";
import {
    PaginationBar,
    RefreshButton,
    SearchInput,
    SkeletonRows,
} from "@/components/ui";

export interface FundsHistoryFilterOption<TFilter extends string> {
    label: string;
    value: TFilter;
}

interface FundsHistoryShellProps<TFilter extends string> {
    filters: FundsHistoryFilterOption<TFilter>[];
    selectedFilter: TFilter;
    onFilterChange: (value: TFilter) => void;
    searchInput: string;
    onSearchInputChange: (value: string) => void;
    onSearchSubmit: (e: React.FormEvent) => void;
    onClearSearch: () => void;
    searchPlaceholder: string;
    searchFormClassName?: string;
    isRefreshing: boolean;
    onRefresh: () => void;
    refreshTitle: string;
    refreshAriaLabel?: string;
    isLoading: boolean;
    skeletonRowHeightClassName?: string;
    skeletonColumnWidths?: string[];
    error: string | null;
    isEmpty: boolean;
    emptyIcon: React.ReactNode;
    emptyTitle: string;
    emptyDescription: string;
    hasActiveFilters: boolean;
    onClearAllFilters: () => void;
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    paginationSummary: React.ReactNode;
    onClose?: () => void;
    className?: string;
    children: React.ReactNode;
}

export function FundsHistoryShell<TFilter extends string>({
    filters,
    selectedFilter,
    onFilterChange,
    searchInput,
    onSearchInputChange,
    onSearchSubmit,
    onClearSearch,
    searchPlaceholder,
    searchFormClassName = "min-w-[260px] sm:w-72",
    isRefreshing,
    onRefresh,
    refreshTitle,
    refreshAriaLabel,
    isLoading,
    skeletonRowHeightClassName = "h-11",
    skeletonColumnWidths,
    error,
    isEmpty,
    emptyIcon,
    emptyTitle,
    emptyDescription,
    hasActiveFilters,
    onClearAllFilters,
    page,
    totalPages,
    onPageChange,
    paginationSummary,
    onClose,
    className = "flex flex-col flex-1 overflow-hidden",
    children,
}: FundsHistoryShellProps<TFilter>) {
    return (
        <div className={className}>
            <div className="px-6 py-3 border-b border-dash-border bg-dash-panel-2/30 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
                <div className="flex flex-wrap items-center gap-1.5">
                    {filters.map((filter) => {
                        const isSelected = selectedFilter === filter.value;
                        return (
                            <button
                                key={filter.value}
                                type="button"
                                onClick={() => onFilterChange(filter.value)}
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
                    <form onSubmit={onSearchSubmit} className={searchFormClassName}>
                        <SearchInput
                            variant="dash"
                            inputSize="sm"
                            value={searchInput}
                            onChange={onSearchInputChange}
                            onClear={onClearSearch}
                            placeholder={searchPlaceholder}
                            className="bg-dash-card font-sans"
                        />
                    </form>

                    <RefreshButton
                        variant="dash"
                        compact
                        isRefreshing={isRefreshing}
                        onClick={onRefresh}
                        title={refreshTitle}
                        aria-label={refreshAriaLabel}
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                {isLoading ? (
                    <SkeletonRows
                        rows={5}
                        rowHeightClassName={skeletonRowHeightClassName}
                        columnWidths={skeletonColumnWidths}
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
                            onClick={onRefresh}
                            className="mt-3 px-3 py-1.5 text-xs font-medium rounded border border-dash-border text-dash-text hover:bg-dash-card transition-colors cursor-pointer"
                        >
                            Retry
                        </button>
                    </div>
                ) : isEmpty ? (
                    <div className="text-center py-12">
                        {emptyIcon}
                        <p className="text-sm font-medium text-dash-text">{emptyTitle}</p>
                        <p className="text-xs text-dash-text-muted mt-1 max-w-sm mx-auto">
                            {emptyDescription}
                        </p>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={onClearAllFilters}
                                className="mt-3 text-xs text-primary-green hover:underline cursor-pointer"
                            >
                                Clear all filters
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">{children}</div>
                )}
            </div>

            <PaginationBar
                variant="dash"
                page={page}
                totalPages={totalPages}
                onPageChange={onPageChange}
                isLoading={isLoading}
                hideControlsOnSinglePage
                className="bg-dash-panel-2/50"
                summary={paginationSummary}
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
}
