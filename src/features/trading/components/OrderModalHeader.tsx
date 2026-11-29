import type { FC, PointerEvent as ReactPointerEvent } from "react";
import { formatINR } from "@/utils";
import type { OrderSide } from "../types";

export interface OrderModalHeaderProps {
    symbol: string;
    exchange: string;
    stockName?: string;
    currentPrice: number;
    quoteChange: number;
    quoteChangePercent: number;
    isQuotePositive: boolean;
    flashDirection: "up" | "down" | null;
    side: OrderSide;
    onSideChange: (side: OrderSide) => void;
    isDragging: boolean;
    onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => void;
    onClose: () => void;
    isAmo: boolean;
    isEnforcingHours: boolean;
    marketIstTime?: string;
    onDisableManualAmo: () => void;
    isMisBlocked: boolean;
}

/**
 * Draggable OrderPlacementModal header bar with live LTP readout, BUY/SELL toggle,
 * close action, and AMO / MIS cutoff status banners.
 */
export const OrderModalHeader: FC<OrderModalHeaderProps> = ({
    symbol,
    exchange,
    stockName,
    currentPrice,
    quoteChange,
    quoteChangePercent,
    isQuotePositive,
    flashDirection,
    side,
    onSideChange,
    isDragging,
    onPointerDown,
    onClose,
    isAmo,
    isEnforcingHours,
    marketIstTime,
    onDisableManualAmo,
    isMisBlocked,
}) => {
    const isBuy = side === "BUY";
    const subtleBg = isBuy ? "bg-[#00873e]/10" : "bg-[#c83200]/10";

    return (
        <>
            <div
                onPointerDown={onPointerDown}
                style={{ cursor: isDragging ? "grabbing" : "grab" }}
                className={`px-5 py-3.5 border-b border-dash-border ${subtleBg} flex items-center justify-between select-none touch-none cursor-grab active:cursor-grabbing`}
                title="Drag to reposition window"
            >
                <div className="flex items-center gap-3 select-none cursor-grab active:cursor-grabbing">
                    <div className="flex flex-col cursor-grab active:cursor-grabbing">
                        <div className="flex items-baseline gap-2 cursor-grab active:cursor-grabbing">
                            <span className="text-base font-bold text-dash-text tracking-tight cursor-grab active:cursor-grabbing">
                                {symbol}
                            </span>
                            <span className="text-[10px] font-semibold text-dash-text-muted px-1.5 py-0.5 rounded bg-dash-panel-2 border border-dash-border cursor-grab active:cursor-grabbing">
                                {exchange}
                            </span>
                        </div>
                        {stockName && (
                            <span className="text-[11px] text-dash-text-muted line-clamp-1 cursor-grab active:cursor-grabbing">
                                {stockName}
                            </span>
                        )}
                    </div>

                    <div className="flex items-baseline gap-1.5 font-mono ml-1 cursor-grab active:cursor-grabbing">
                        <span
                            className={`text-sm font-bold transition-colors duration-200 cursor-grab active:cursor-grabbing ${
                                flashDirection === "up"
                                    ? "text-[#22c55e]"
                                    : flashDirection === "down"
                                    ? "text-[#ef4444]"
                                    : "text-dash-text"
                            }`}
                        >
                            ₹{formatINR(currentPrice)}
                        </span>
                        <span
                            className={`text-[11px] font-mono font-medium cursor-grab active:cursor-grabbing ${
                                isQuotePositive ? "text-[#22c55e]" : "text-[#ef4444]"
                            }`}
                        >
                            {isQuotePositive ? `+${quoteChange.toFixed(2)}` : quoteChange.toFixed(2)}{" "}
                            ({isQuotePositive ? `+${quoteChangePercent.toFixed(2)}%` : `${quoteChangePercent.toFixed(2)}%`})
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-2.5">
                    <div className="flex items-center p-0.5 bg-dash-panel-2 rounded-lg border border-dash-border">
                        <button
                            type="button"
                            onClick={() => onSideChange("BUY")}
                            className={`px-3 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
                                isBuy
                                    ? "bg-[#00873e] text-white shadow-xs"
                                    : "text-dash-text-muted hover:text-dash-text"
                            }`}
                        >
                            BUY
                        </button>
                        <button
                            type="button"
                            onClick={() => onSideChange("SELL")}
                            className={`px-3 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
                                !isBuy
                                    ? "bg-[#c83200] text-white shadow-xs"
                                    : "text-dash-text-muted hover:text-dash-text"
                            }`}
                        >
                            SELL
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 text-dash-text-muted hover:text-dash-text rounded-md hover:bg-dash-panel-2 transition-colors cursor-pointer"
                        aria-label="Close"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>
            </div>

            {isAmo && (
                <div className="px-5 py-2 bg-indigo-500/10 border-b border-indigo-500/20 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-400 shrink-0">
                            AMO
                        </span>
                        <span className="text-dash-text-muted text-[11px]">
                            Market is closed{marketIstTime ? ` (${marketIstTime})` : ""}. Order will be placed upon market open at 09:15 AM IST.
                        </span>
                    </div>
                    {!isEnforcingHours && (
                        <button
                            type="button"
                            onClick={onDisableManualAmo}
                            className="text-[10px] text-dash-text-muted hover:text-dash-text underline cursor-pointer shrink-0 ml-2"
                        >
                            Disable
                        </button>
                    )}
                </div>
            )}

            {isMisBlocked && (
                <div className="px-5 py-2 bg-amber-500/10 border-b border-amber-500/20 flex items-center gap-2 text-[11px] text-amber-400">
                    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span>MIS Cutoff: Intraday blocked after 03:20 PM IST. Please select Longterm CNC.</span>
                </div>
            )}
        </>
    );
};
