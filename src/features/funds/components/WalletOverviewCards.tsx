import React from "react";
import { formatCurrencyINR } from "@/utils";
import type { WalletOverviewDTO } from "../types";

interface WalletOverviewCardsProps {
    overview: WalletOverviewDTO | null;
    isLoading: boolean;
    ledgerBalance: number;
    availableMargin: number;
}

function renderTradingStatus(status: string | undefined) {
    const normalized = (status || "ACTIVE").toUpperCase();
    if (normalized === "ACTIVE") {
        return (
            <span className="text-primary-green font-medium flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-green animate-pulse"></span>
                Active
            </span>
        );
    }
    if (normalized === "FROZEN") {
        return (
            <span className="text-amber-400 font-medium flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                Frozen
            </span>
        );
    }
    return (
        <span className="text-rose-400 font-medium flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
            Suspended
        </span>
    );
}

export const WalletOverviewCards: React.FC<WalletOverviewCardsProps> = ({
    overview,
    isLoading,
    ledgerBalance,
    availableMargin,
}) => {
    const showSkeleton = isLoading && !overview;

    return (
        <div className="flex flex-col gap-4 h-full overflow-hidden">
            <div className="rounded-lg border border-dash-border bg-dash-panel-2 p-5 shrink-0">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-dash-text-muted uppercase tracking-wider">
                        Total Virtual Balance
                    </span>
                    <span className="text-[11px] font-medium text-primary-green bg-primary-green/10 px-2 py-0.5 rounded">
                        Ledger Balance
                    </span>
                </div>
                <div className="flex items-baseline gap-2 mt-2">
                    {showSkeleton ? (
                        <div className="h-9 w-48 bg-dash-border/60 rounded animate-pulse my-0.5"></div>
                    ) : (
                        <p
                            id="availableVirtualDisplay"
                            className="text-3xl font-semibold text-dash-text font-mono tracking-tight"
                        >
                            {formatCurrencyINR(ledgerBalance)}
                        </p>
                    )}
                    <span className="text-xs text-dash-text-muted font-medium">V-INR</span>
                </div>
                <p className="text-xs text-dash-text-muted mt-1">
                    Total cash in account ledger
                </p>
            </div>

            <div className="rounded-lg border border-dash-border bg-dash-panel-2 p-5 flex-1 flex flex-col justify-between overflow-hidden">
                <div>
                    <h2 className="text-sm font-semibold text-dash-text border-b border-dash-border pb-3">
                        Capital & Margin Details
                    </h2>

                    <div className="space-y-3.5 text-xs pt-3.5">
                        <div className="flex justify-between items-center text-dash-text-muted">
                            <span>Available Margin</span>
                            {showSkeleton ? (
                                <div className="h-4 w-24 bg-dash-border/60 rounded animate-pulse"></div>
                            ) : (
                                <span className="font-mono font-semibold text-primary-green">
                                    {formatCurrencyINR(availableMargin)}
                                </span>
                            )}
                        </div>
                        <div className="flex justify-between items-center text-dash-text-muted">
                            <span>Used Margin (Open Positions)</span>
                            {showSkeleton ? (
                                <div className="h-4 w-20 bg-dash-border/60 rounded animate-pulse"></div>
                            ) : (
                                <span className="font-mono font-medium text-dash-text">
                                    {formatCurrencyINR(overview?.usedMargin ?? 0)}
                                </span>
                            )}
                        </div>
                        <div className="pt-3 border-t border-dash-border flex justify-between items-center text-dash-text-muted">
                            <span className="font-medium text-dash-text">Total Virtual Money Bought</span>
                            {showSkeleton ? (
                                <div className="h-4 w-28 bg-dash-border/60 rounded animate-pulse"></div>
                            ) : (
                                <span
                                    id="totalVirtualDisplay"
                                    className="font-mono font-semibold text-dash-text"
                                >
                                    {formatCurrencyINR(overview?.totalVirtualMoneyBought ?? 0)}
                                </span>
                            )}
                        </div>
                        <div className="flex justify-between items-center text-dash-text-muted">
                            <span className="font-medium text-dash-text">Total Real Money Used</span>
                            {showSkeleton ? (
                                <div className="h-4 w-24 bg-dash-border/60 rounded animate-pulse"></div>
                            ) : (
                                <span id="totalRealDisplay" className="font-mono font-semibold text-dash-text">
                                    {formatCurrencyINR(overview?.totalRealMoneyUsed ?? 0)}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="pt-3 border-t border-dash-border space-y-2.5 text-xs text-dash-text-muted">
                    <div className="flex items-center justify-between">
                        <span>Trading Status</span>
                        {renderTradingStatus(overview?.tradingStatus)}
                    </div>
                    <div className="flex items-center justify-between">
                        <span>Settlement Cycle</span>
                        <span className="text-dash-text font-mono text-[11px]">Instant (T+0)</span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span>Virtual Currency</span>
                        <span className="text-dash-text font-mono text-[11px]">V-INR</span>
                    </div>
                </div>
            </div>
        </div>
    );
};
