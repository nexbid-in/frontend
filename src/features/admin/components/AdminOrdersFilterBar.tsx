import { useState, type FC } from "react";
import { Spinner } from "@/components/ui";
import { DateRangePicker, FilterSelect, type FilterSelectOption } from "@/features/trading";
import { validateDateRange } from "@/utils/dateRange";
import type {
    AdminOrderFilterAmo,
    AdminOrderFilterProduct,
    AdminOrderFilterSide,
    AdminOrderFilterStatus,
} from "../types";

export interface AdminOrdersFilterState {
    status: AdminOrderFilterStatus;
    side: AdminOrderFilterSide;
    product: AdminOrderFilterProduct;
    amo: AdminOrderFilterAmo;
    startDate: string;
    endDate: string;
}

export interface AdminOrdersFilterBarProps {
    filters: AdminOrdersFilterState;
    onChange: (next: AdminOrdersFilterState) => void;
    onSubmit: () => void;
    isLoading?: boolean;
}

const STATUS_OPTIONS: readonly FilterSelectOption<AdminOrderFilterStatus>[] = [
    { value: "ALL", label: "All Statuses" },
    { value: "PENDING", label: "Pending Only" },
    { value: "EXECUTED", label: "Executed Only" },
    { value: "CANCELLED", label: "Cancelled" },
    { value: "REJECTED", label: "Rejected" },
];

const SIDE_OPTIONS: readonly FilterSelectOption<AdminOrderFilterSide>[] = [
    { value: "ALL", label: "All Sides" },
    { value: "BUY", label: "Buy Orders" },
    { value: "SELL", label: "Sell Orders" },
];

const PRODUCT_OPTIONS: readonly FilterSelectOption<AdminOrderFilterProduct>[] = [
    { value: "ALL", label: "All Products" },
    { value: "MIS", label: "Intraday (MIS)" },
    { value: "CNC", label: "Longterm (CNC)" },
];

const SESSION_OPTIONS: readonly FilterSelectOption<AdminOrderFilterAmo>[] = [
    { value: "ALL", label: "All Sessions" },
    { value: "AMO_ONLY", label: "AMO Only" },
    { value: "REGULAR_ONLY", label: "Regular Market" },
];

/**
 * Single-row filter bar matching ReportFilterBar for admin order queries.
 */
export const AdminOrdersFilterBar: FC<AdminOrdersFilterBarProps> = ({
    filters,
    onChange,
    onSubmit,
    isLoading = false,
}) => {
    const [submitError, setSubmitError] = useState<string | null>(null);

    const handleDateRangeChange = (nextFrom: string, nextTo: string) => {
        setSubmitError(null);
        onChange({ ...filters, startDate: nextFrom, endDate: nextTo });
    };

    const handleValidatedSubmit = () => {
        if (filters.startDate || filters.endDate) {
            const validation = validateDateRange(filters.startDate, filters.endDate);
            if (!validation.isValid) {
                setSubmitError(validation.error);
                return;
            }
        }
        setSubmitError(null);
        onSubmit();
    };

    return (
        <div className="bg-dash-panel border border-dash-border rounded-lg p-4 sm:p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-end gap-4 sm:gap-5">
                <div className="lg:flex-1 min-w-0 flex flex-col gap-1.5">
                    <label className="text-[11px] font-medium text-dash-text-muted select-none">
                        Status
                    </label>
                    <FilterSelect<AdminOrderFilterStatus>
                        ariaLabel="Status"
                        value={filters.status}
                        options={STATUS_OPTIONS}
                        onChange={(status) => onChange({ ...filters, status })}
                        disabled={isLoading}
                    />
                </div>

                <div className="lg:flex-1 min-w-0 flex flex-col gap-1.5">
                    <label className="text-[11px] font-medium text-dash-text-muted select-none">
                        Side
                    </label>
                    <FilterSelect<AdminOrderFilterSide>
                        ariaLabel="Side"
                        value={filters.side}
                        options={SIDE_OPTIONS}
                        onChange={(side) => onChange({ ...filters, side })}
                        disabled={isLoading}
                    />
                </div>

                <div className="lg:flex-1 min-w-0 flex flex-col gap-1.5">
                    <label className="text-[11px] font-medium text-dash-text-muted select-none">
                        Product
                    </label>
                    <FilterSelect<AdminOrderFilterProduct>
                        ariaLabel="Product"
                        value={filters.product}
                        options={PRODUCT_OPTIONS}
                        onChange={(product) => onChange({ ...filters, product })}
                        disabled={isLoading}
                    />
                </div>

                <div className="lg:flex-1 min-w-0 flex flex-col gap-1.5">
                    <label className="text-[11px] font-medium text-dash-text-muted select-none">
                        Session
                    </label>
                    <FilterSelect<AdminOrderFilterAmo>
                        ariaLabel="Session"
                        value={filters.amo}
                        options={SESSION_OPTIONS}
                        onChange={(amo) => onChange({ ...filters, amo })}
                        disabled={isLoading}
                    />
                </div>

                <DateRangePicker
                    fromDate={filters.startDate}
                    toDate={filters.endDate}
                    onChange={handleDateRangeChange}
                    disabled={isLoading}
                    placeholder="All dates"
                />

                <div className="sm:col-span-2 lg:col-span-auto shrink-0 flex items-end">
                    <button
                        type="button"
                        onClick={handleValidatedSubmit}
                        disabled={isLoading}
                        className="w-full sm:w-11 lg:w-11 h-9 rounded bg-primary-green hover:bg-primary-green-hover active:bg-emerald-700 text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 shadow-sm select-none"
                        title="Apply Filters"
                        aria-label="Apply Filters"
                    >
                        {isLoading ? (
                            <Spinner size="md" className="text-white" />
                        ) : (
                            <svg
                                className="w-4 h-4 text-white"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="2.5"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                                />
                            </svg>
                        )}
                    </button>
                </div>
            </div>

            {submitError && (
                <p className="mt-2.5 text-xs text-rose-400 font-medium">{submitError}</p>
            )}
        </div>
    );
};
