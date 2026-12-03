import type { FC } from "react";
import { ToggleSwitch } from "./ToggleSwitch";
import type { AdminStockItem } from "../types";

export interface AdminStockRowProps {
    stock: AdminStockItem;
    isMarketOpenBlocked?: boolean;
    onToggleActive: (stock: AdminStockItem, nextActive: boolean) => void;
    onToggleTradable: (stock: AdminStockItem, nextTradable: boolean) => void;
    onEdit: (stock: AdminStockItem) => void;
    onDelete: (stock: AdminStockItem) => void;
}

const MARKET_HOURS_LOCK_TOOLTIP =
    "Instruments can only be activated or deactivated during off-market hours (outside Mon-Fri 09:15 AM - 03:30 PM IST).";

export const AdminStockRow: FC<AdminStockRowProps> = ({
    stock,
    isMarketOpenBlocked = false,
    onToggleActive,
    onToggleTradable,
    onEdit,
    onDelete,
}) => {
    const isEquity = stock.type === "EQUITY";
    const isTradableDisabled = !isEquity || !stock.isActive;
    const tradableTooltip = !isEquity
        ? "Indices are view-only and cannot be traded"
        : "Activate instrument to enable trading";

    return (
        <tr className="hover:bg-panel-2/40 transition-colors group">
            <td className="py-3 px-4">
                <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold text-text-primary tracking-tight">
                        {stock.symbol}
                    </span>
                    <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-panel-2 border border-border-muted text-text-secondary uppercase">
                        {stock.exchange || "NSE"}
                    </span>
                </div>
            </td>

            <td className="py-3 px-4 font-medium text-text-primary max-w-[220px] truncate">
                {stock.name}
            </td>

            <td className="py-3 px-4">
                <span
                    className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                        isEquity
                            ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20"
                            : "bg-purple-500/10 text-purple-400 border-purple-500/20"
                    }`}
                >
                    {isEquity ? "EQUITY" : "INDEX"}
                </span>
            </td>

            <td className="py-3 px-4 text-text-secondary text-xs max-w-[160px] truncate">
                {stock.sector || <span className="text-text-secondary/40">—</span>}
            </td>

            <td className="py-3 px-4">
                {stock.feedSymbol ? (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-mono font-medium bg-panel-2 border border-border-muted text-text-primary">
                        {stock.feedSymbol}
                    </span>
                ) : (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-muted/30 text-text-secondary/70">
                        Default
                    </span>
                )}
            </td>

            <td className="py-3 px-4 text-center">
                <div className="inline-flex items-center justify-center">
                    <ToggleSwitch
                        checked={stock.isActive}
                        onChange={(next) => onToggleActive(stock, next)}
                        disabled={isMarketOpenBlocked}
                        disabledTooltip={MARKET_HOURS_LOCK_TOOLTIP}
                        size="sm"
                    />
                </div>
            </td>

            <td className="py-3 px-4 text-center">
                <div className="inline-flex items-center justify-center">
                    <ToggleSwitch
                        checked={isTradableDisabled ? false : stock.isTradable}
                        onChange={(next) => onToggleTradable(stock, next)}
                        disabled={isTradableDisabled}
                        disabledTooltip={tradableTooltip}
                        size="sm"
                    />
                </div>
            </td>

            <td className="py-3 px-4 text-right">
                <div className="flex items-center justify-end gap-1">
                    <button
                        type="button"
                        onClick={() => onEdit(stock)}
                        className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-panel-2 transition-colors cursor-pointer"
                        title="Edit instrument metadata"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                        </svg>
                    </button>

                    {stock.canDelete && (
                        <button
                            type="button"
                            onClick={() => onDelete(stock)}
                            className="p-1.5 rounded-lg text-text-secondary hover:text-red hover:bg-red/10 transition-colors cursor-pointer"
                            title="Delete instrument"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                            </svg>
                        </button>
                    )}
                </div>
            </td>
        </tr>
    );
};
