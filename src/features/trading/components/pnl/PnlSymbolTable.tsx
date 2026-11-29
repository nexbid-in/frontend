import { useState, useMemo, type FC } from "react";
import { PaginationBar, SearchInput, SkeletonTable } from "@/components/ui";
import type { PnlSymbolSummary } from "../../types";
import { formatCurrencyINR } from "../../utils/pnlFormatters";

interface PnlSymbolTableProps {
    symbols: PnlSymbolSummary[];
    isLoading?: boolean;
    onResetFilters?: () => void;
}

export const PnlSymbolTable: FC<PnlSymbolTableProps> = ({
    symbols,
    isLoading = false,
    onResetFilters,
}) => {
    // 1. Search & Filter State
    const [searchQuery, setSearchQuery] = useState("");
    const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

    // 2. Pagination State (10 items per page as in Zerodha Screenshot 3)
    const [currentPage, setCurrentPage] = useState(1);
    const PAGE_SIZE = 10;

    // Filter by search query
    const filteredList = useMemo(() => {
        let list = symbols;
        if (searchQuery.trim()) {
            const term = searchQuery.trim().toLowerCase();
            list = list.filter((s) => s.symbol.toLowerCase().includes(term));
        }

        // Sort by Net Realised P&L
        return [...list].sort((a, b) => {
            const diff = a.netRealizedPnL - b.netRealizedPnL;
            return sortDirection === "desc" ? -diff : diff;
        });
    }, [symbols, searchQuery, sortDirection]);

    // Pagination calculations
    const totalCount = filteredList.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    const paginatedSymbols = useMemo(() => {
        const start = (currentPage - 1) * PAGE_SIZE;
        return filteredList.slice(start, start + PAGE_SIZE);
    }, [filteredList, currentPage]);

    if (isLoading) {
        return <SkeletonTable rows={5} />;
    }

    const startRow = totalCount === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
    const endRow = Math.min(totalCount, currentPage * PAGE_SIZE);

    return (
        <div className="bg-dash-panel border border-dash-border rounded-lg flex flex-col">
            {/* Top Toolbar: Search on left, Manage Tags & Download on right */}
            <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-dash-border">
                {/* Search */}
                <SearchInput
                    variant="dash"
                    inputSize="md"
                    value={searchQuery}
                    onChange={(value) => {
                        setSearchQuery(value);
                        setCurrentPage(1);
                    }}
                    placeholder="Search"
                    containerClassName="w-full sm:w-64"
                    className="rounded hover:border-dash-border-hover"
                />

                {/* Right Actions */}
                <div className="flex items-center gap-4 text-xs font-medium text-dash-text">
                    <button
                        type="button"
                        className="inline-flex items-center gap-1.5 text-primary-green hover:text-emerald-400 cursor-pointer transition-colors"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.75">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                        </svg>
                        <span>Download</span>
                    </button>
                </div>
            </div>

            {/* Zero State */}
            {totalCount === 0 ? (
                <div className="p-12 text-center flex flex-col items-center justify-center">
                    <p className="text-sm font-medium text-dash-text mb-1">
                        No trade positions found for this query.
                    </p>
                    <p className="text-xs text-dash-text-muted mb-4">
                        Try clearing search terms or selecting another date range or segment.
                    </p>
                    {onResetFilters && (
                        <button
                            type="button"
                            onClick={onResetFilters}
                            className="px-3.5 py-1.5 rounded bg-dash-panel-2 border border-dash-border hover:bg-dash-panel-3 text-xs font-semibold text-dash-text cursor-pointer transition-colors"
                        >
                            Reset filters
                        </button>
                    )}
                </div>
            ) : (
                /* Main Table */
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead>
                            <tr className="border-b border-dash-border text-[11px] font-medium text-dash-text-muted bg-dash-panel select-none">
                                <th className="py-3 px-4 font-normal">Symbol</th>
                                <th className="py-3 px-4 text-right font-normal">Qty.</th>
                                <th className="py-3 px-4 text-right font-normal">Buy avg.</th>
                                <th className="py-3 px-4 text-right font-normal">Buy value</th>
                                <th className="py-3 px-4 text-right font-normal">Sell avg.</th>
                                <th className="py-3 px-4 text-right font-normal">Sell value</th>
                                <th
                                    className="py-3 px-4 text-right font-normal cursor-pointer hover:text-dash-text"
                                    onClick={() => setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"))}
                                    title="Click to sort by Net Realised P&L"
                                >
                                    <span>Net realised P&L</span>
                                    <span className="ml-1">{sortDirection === "desc" ? "▾" : "▴"}</span>
                                </th>
                                <th className="py-3 px-4 text-right font-normal">Unrealised P&L</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dash-border/60">
                            {paginatedSymbols.map((item) => {
                                const isNetProfit = item.netRealizedPnL >= 0;
                                const isUnrealizedProfit = item.unrealizedPnL >= 0;

                                return (
                                    <tr
                                        key={item.symbol}
                                        className="hover:bg-dash-panel-2/30 transition-colors duration-100"
                                    >
                                        {/* Symbol column: Ticker + NSE */}
                                        <td className="py-3.5 px-4 font-medium whitespace-nowrap">
                                            <div className="flex items-center gap-1.5">
                                                <span className="font-semibold text-dash-text">
                                                    {item.symbol}
                                                </span>
                                                <span className="text-[10px] text-dash-text-muted font-normal">
                                                    {item.exchange || "NSE"}
                                                </span>
                                            </div>
                                        </td>

                                        {/* Qty. */}
                                        <td className="py-3.5 px-4 text-right font-mono whitespace-nowrap text-dash-text">
                                            {item.quantity}
                                        </td>

                                        {/* Buy avg. */}
                                        <td className="py-3.5 px-4 text-right font-mono whitespace-nowrap text-dash-text">
                                            {formatCurrencyINR(item.buyAvg, false, false)}
                                        </td>

                                        {/* Buy value */}
                                        <td className="py-3.5 px-4 text-right font-mono whitespace-nowrap text-dash-text">
                                            {formatCurrencyINR(item.buyValue, false, false)}
                                        </td>

                                        {/* Sell avg. */}
                                        <td className="py-3.5 px-4 text-right font-mono whitespace-nowrap text-dash-text">
                                            {formatCurrencyINR(item.sellAvg, false, false)}
                                        </td>

                                        {/* Sell value */}
                                        <td className="py-3.5 px-4 text-right font-mono whitespace-nowrap text-dash-text">
                                            {formatCurrencyINR(item.sellValue, false, false)}
                                        </td>

                                        {/* Net realised P&L ▾ */}
                                        <td className="py-3.5 px-4 text-right font-mono whitespace-nowrap">
                                            <span className={`font-semibold ${isNetProfit ? "text-[#22c55e]" : "text-[#ef4444]"}`}>
                                                {formatCurrencyINR(item.netRealizedPnL, true, true)}
                                            </span>
                                        </td>

                                        {/* Unrealised P&L */}
                                        <td className="py-3.5 px-4 text-right font-mono whitespace-nowrap">
                                            {item.openQuantity > 0 ? (
                                                <div>
                                                    <span className={`font-semibold ${isUnrealizedProfit ? "text-[#22c55e]" : "text-[#ef4444]"}`}>
                                                        {formatCurrencyINR(item.unrealizedPnL, true, true)}
                                                    </span>
                                                    <span className="text-[10px] block text-dash-text-muted font-sans mt-0.5">
                                                        Open: {item.openQuantity}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-dash-text-muted font-mono">0.00</span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {totalCount > 0 && (
                <PaginationBar
                    variant="dash"
                    mode="numbered"
                    page={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                    className="p-4 sm:p-5"
                    summary={
                        <span>
                            Showing page {currentPage} (rows {startRow} - {endRow} out of {totalCount})
                        </span>
                    }
                />
            )}
        </div>
    );
};
