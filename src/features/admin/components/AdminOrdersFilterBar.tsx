import type { FC } from "react";
import { SearchInput } from "@/components/ui";
import type {
    AdminOrderFilterAmo,
    AdminOrderFilterProduct,
    AdminOrderFilterSide,
    AdminOrderFilterStatus,
} from "../types";

export interface AdminOrdersFilterBarProps {
    searchQuery: string;
    statusFilter: AdminOrderFilterStatus;
    sideFilter: AdminOrderFilterSide;
    productFilter: AdminOrderFilterProduct;
    amoFilter: AdminOrderFilterAmo;
    startDate: string;
    endDate: string;
    hasActiveFilters: boolean;
    onSearchChange: (value: string) => void;
    onStatusChange: (value: AdminOrderFilterStatus) => void;
    onSideChange: (value: AdminOrderFilterSide) => void;
    onProductChange: (value: AdminOrderFilterProduct) => void;
    onAmoChange: (value: AdminOrderFilterAmo) => void;
    onStartDateChange: (value: string) => void;
    onEndDateChange: (value: string) => void;
    onReset: () => void;
}

const SELECT_CLASS =
    "w-full bg-panel-2 border border-border-muted rounded-lg px-2.5 py-2 text-xs text-text-secondary focus:outline-none focus:border-primary-green transition-colors cursor-pointer";

const DATE_INPUT_CLASS =
    "bg-panel-2 border border-border-muted rounded-lg px-2 py-1 text-xs text-text-secondary focus:outline-none focus:border-primary-green transition-colors cursor-pointer";

/**
 * Filter toolbar and date range controls for AdminOrdersPage.
 */
export const AdminOrdersFilterBar: FC<AdminOrdersFilterBarProps> = ({
    searchQuery,
    statusFilter,
    sideFilter,
    productFilter,
    amoFilter,
    startDate,
    endDate,
    hasActiveFilters,
    onSearchChange,
    onStatusChange,
    onSideChange,
    onProductChange,
    onAmoChange,
    onStartDateChange,
    onEndDateChange,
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
                    placeholder="Search order ID, symbol, user ID..."
                    containerClassName="lg:col-span-4"
                />

                <div className="lg:col-span-2">
                    <select
                        value={statusFilter}
                        onChange={(e) => onStatusChange(e.target.value as AdminOrderFilterStatus)}
                        className={SELECT_CLASS}
                    >
                        <option value="ALL">All Statuses</option>
                        <option value="PENDING">Pending Only</option>
                        <option value="EXECUTED">Executed Only</option>
                        <option value="CANCELLED">Cancelled</option>
                        <option value="REJECTED">Rejected</option>
                    </select>
                </div>

                <div className="lg:col-span-2">
                    <select
                        value={sideFilter}
                        onChange={(e) => onSideChange(e.target.value as AdminOrderFilterSide)}
                        className={SELECT_CLASS}
                    >
                        <option value="ALL">All Sides</option>
                        <option value="BUY">Buy Orders</option>
                        <option value="SELL">Sell Orders</option>
                    </select>
                </div>

                <div className="lg:col-span-2">
                    <select
                        value={productFilter}
                        onChange={(e) => onProductChange(e.target.value as AdminOrderFilterProduct)}
                        className={SELECT_CLASS}
                    >
                        <option value="ALL">All Products</option>
                        <option value="MIS">Intraday (MIS)</option>
                        <option value="CNC">Longterm (CNC)</option>
                    </select>
                </div>

                <div className="lg:col-span-2">
                    <select
                        value={amoFilter}
                        onChange={(e) => onAmoChange(e.target.value as AdminOrderFilterAmo)}
                        className={SELECT_CLASS}
                    >
                        <option value="ALL">All Sessions</option>
                        <option value="AMO_ONLY">AMO Only</option>
                        <option value="REGULAR_ONLY">Regular Market</option>
                    </select>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-text-secondary text-[11px] font-medium">Date Range:</span>
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => onStartDateChange(e.target.value)}
                        className={DATE_INPUT_CLASS}
                    />
                    <span className="text-text-secondary">to</span>
                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) => onEndDateChange(e.target.value)}
                        className={DATE_INPUT_CLASS}
                    />
                </div>

                {hasActiveFilters && (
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
                )}
            </div>
        </>
    );
};
