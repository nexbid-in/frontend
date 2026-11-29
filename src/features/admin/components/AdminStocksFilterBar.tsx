import type { FC } from "react";
import { SearchInput } from "@/components/ui";

export type StockTypeFilter = "ALL" | "EQUITY" | "INDEX";
export type StockStatusFilter = "ALL" | "ACTIVE" | "INACTIVE";
export type StockTradableFilter = "ALL" | "TRADABLE" | "VIEW_ONLY";

export interface AdminStocksFilterBarProps {
    searchQuery: string;
    typeFilter: StockTypeFilter;
    statusFilter: StockStatusFilter;
    tradableFilter: StockTradableFilter;
    hasActiveFilters: boolean;
    onSearchChange: (value: string) => void;
    onTypeChange: (value: StockTypeFilter) => void;
    onStatusChange: (value: StockStatusFilter) => void;
    onTradableChange: (value: StockTradableFilter) => void;
    onReset: () => void;
}

const SELECT_CLASS =
    "w-full bg-panel-2 border border-border-muted rounded-lg px-2.5 py-2 text-xs text-text-secondary focus:outline-none focus:border-primary-green transition-colors cursor-pointer";

/**
 * Filter toolbar for AdminStocksPage.
 */
export const AdminStocksFilterBar: FC<AdminStocksFilterBarProps> = ({
    searchQuery,
    typeFilter,
    statusFilter,
    tradableFilter,
    hasActiveFilters,
    onSearchChange,
    onTypeChange,
    onStatusChange,
    onTradableChange,
    onReset,
}) => {
    return (
        <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-1">
                <SearchInput
                    variant="admin"
                    inputSize="md"
                    value={searchQuery}
                    onChange={onSearchChange}
                    placeholder="Search symbol, company name, or feed ticker..."
                    containerClassName="lg:col-span-6"
                />

                <div className="lg:col-span-2">
                    <select
                        value={typeFilter}
                        onChange={(e) => onTypeChange(e.target.value as StockTypeFilter)}
                        className={SELECT_CLASS}
                    >
                        <option value="ALL">All Types</option>
                        <option value="EQUITY">Equities Only</option>
                        <option value="INDEX">Indices Only</option>
                    </select>
                </div>

                <div className="lg:col-span-2">
                    <select
                        value={statusFilter}
                        onChange={(e) => onStatusChange(e.target.value as StockStatusFilter)}
                        className={SELECT_CLASS}
                    >
                        <option value="ALL">All Statuses</option>
                        <option value="ACTIVE">Active Only</option>
                        <option value="INACTIVE">Inactive Only</option>
                    </select>
                </div>

                <div className="lg:col-span-2">
                    <select
                        value={tradableFilter}
                        onChange={(e) => onTradableChange(e.target.value as StockTradableFilter)}
                        className={SELECT_CLASS}
                    >
                        <option value="ALL">All Trading Modes</option>
                        <option value="TRADABLE">Tradable</option>
                        <option value="VIEW_ONLY">View-Only</option>
                    </select>
                </div>
            </div>

            {hasActiveFilters && (
                <div className="flex items-center justify-end pt-1">
                    <button
                        type="button"
                        onClick={onReset}
                        className="text-xs text-text-secondary hover:text-primary-green transition-colors flex items-center gap-1 cursor-pointer"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        <span>Clear Filters</span>
                    </button>
                </div>
            )}
        </>
    );
};
