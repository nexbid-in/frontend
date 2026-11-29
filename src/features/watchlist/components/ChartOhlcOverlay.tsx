import type { FC } from "react";
import type { Bar } from "openalgo-charts";
import { formatINR } from "@/utils";

export interface ChartOhlcOverlayProps {
    isDark: boolean;
    symbol: string;
    exchange: string;
    stockName?: string;
    activeInterval: string;
    isStaleData: boolean;
    activeBar: Bar | null;
    canTrade: boolean;
    buyPrice: number | null;
    sellPrice: number | null;
    spread: string;
    onBuy?: () => void;
    onSell?: () => void;
}

/**
 * Top-left HUD overlay showing active symbol, timeframe, crosshair/latest OHLC readout,
 * offline cache status, and floating Sell/Buy quick execution buttons.
 */
export const ChartOhlcOverlay: FC<ChartOhlcOverlayProps> = ({
    isDark,
    symbol,
    exchange,
    stockName,
    activeInterval,
    isStaleData,
    activeBar,
    canTrade,
    buyPrice,
    sellPrice,
    spread,
    onBuy,
    onSell,
}) => {
    const openVal = activeBar ? activeBar.open : null;
    const highVal = activeBar ? activeBar.high : null;
    const lowVal = activeBar ? activeBar.low : null;
    const closeVal = activeBar ? activeBar.close : null;

    const diff = activeBar && openVal !== null && closeVal !== null ? closeVal - openVal : null;
    const diffPercent = activeBar && openVal && diff !== null ? (diff / openVal) * 100 : null;
    const isUp = (diff ?? 0) >= 0;
    const valueColor = isUp ? "text-[#22c55e]" : "text-[#ef4444]";

    const ohlcItems = [
        { label: "O", val: openVal },
        { label: "H", val: highVal },
        { label: "L", val: lowVal },
        { label: "C", val: closeVal },
    ];

    return (
        <div
            className="absolute top-[48px] left-[52px] pointer-events-none flex flex-col gap-1.5 select-none font-sans drop-shadow-md"
            style={{ zIndex: 35 }}
        >
            <div className="flex items-center gap-2.5 flex-wrap text-sm">
                <div className="flex items-center gap-1.5 font-bold tracking-tight">
                    <span
                        className={`truncate max-w-[380px] text-sm font-bold ${
                            isDark ? "text-[#d1d4dc]" : "text-[#131722]"
                        }`}
                    >
                        {stockName || symbol}
                    </span>
                    <span className="text-[#787b86] font-normal text-sm">·</span>
                    <span className="font-mono text-[#787b86] font-semibold text-[13px]">
                        {activeInterval}
                    </span>
                    <span className="text-[#787b86] font-normal text-sm">·</span>
                    <span className="text-[#787b86] font-mono font-medium uppercase text-[13px]">
                        {exchange}
                    </span>
                    <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                            isDark ? "bg-[#2a2e39]" : "bg-[#e0e3eb]"
                        }`}
                        title="Market Status"
                    >
                        <span
                            className={`w-2 h-[3px] rounded-full ${
                                isDark ? "bg-[#9598a1]" : "bg-[#787b86]"
                            }`}
                        />
                    </span>

                    {isStaleData && (
                        <div
                            className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/10 border border-amber-500/25 text-amber-400 select-none animate-in fade-in"
                            title="Market data feed is temporarily unreachable. Displaying cached historical candles."
                        >
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                            <span>Cached (Offline)</span>
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-2.5 font-mono text-[13px] tabular-nums tracking-tight">
                    {ohlcItems.map((item) => (
                        <div key={item.label} className="flex items-center gap-0.5">
                            <span className="text-[#787b86] text-[12px] font-sans font-medium">
                                {item.label}
                            </span>
                            <span className={item.val !== null ? valueColor : "text-[#787b86]"}>
                                {item.val !== null ? formatINR(item.val) : "—"}
                            </span>
                        </div>
                    ))}
                    {diff !== null && diffPercent !== null && (
                        <div className={`font-semibold ${valueColor}`}>
                            {isUp ? `+${diff.toFixed(2)}` : diff.toFixed(2)} (
                            {isUp ? `+${diffPercent.toFixed(2)}%` : `${diffPercent.toFixed(2)}%`})
                        </div>
                    )}
                </div>
            </div>

            {canTrade && (
                <div className="pointer-events-auto flex items-center gap-2 mt-0.5">
                    <button
                        type="button"
                        disabled={sellPrice === null}
                        onClick={onSell}
                        title={
                            sellPrice === null
                                ? "Market data unavailable"
                                : `Sell ${symbol} at ₹${formatINR(sellPrice)}`
                        }
                        className={`flex flex-col items-center justify-center px-3 py-1 min-w-[76px] rounded-md border border-[#c83200] bg-[#c83200]/10 hover:bg-[#c83200]/20 active:scale-95 transition-all shadow-xs group ${
                            sellPrice === null ? "opacity-40 cursor-not-allowed" : "cursor-pointer"
                        }`}
                    >
                        <span className="font-mono text-xs font-bold text-[#c83200] group-hover:brightness-110">
                            {sellPrice !== null ? formatINR(sellPrice) : "₹ —"}
                        </span>
                        <span className="text-[10px] font-bold text-[#c83200] tracking-wider">
                            SELL
                        </span>
                    </button>

                    <span
                        className="font-mono text-xs font-semibold text-[#787b86] px-0.5 select-none"
                        title={`Bid-Ask Spread: ₹${spread}`}
                    >
                        {spread}
                    </span>

                    <button
                        type="button"
                        disabled={buyPrice === null}
                        onClick={onBuy}
                        title={
                            buyPrice === null
                                ? "Market data unavailable"
                                : `Buy ${symbol} at ₹${formatINR(buyPrice)}`
                        }
                        className={`flex flex-col items-center justify-center px-3 py-1 min-w-[76px] rounded-md border border-[#00873e] bg-[#00873e]/10 hover:bg-[#00873e]/20 active:scale-95 transition-all shadow-xs group ${
                            buyPrice === null ? "opacity-40 cursor-not-allowed" : "cursor-pointer"
                        }`}
                    >
                        <span className="font-mono text-xs font-bold text-[#00873e] group-hover:brightness-110">
                            {buyPrice !== null ? formatINR(buyPrice) : "₹ —"}
                        </span>
                        <span className="text-[10px] font-bold text-[#00873e] tracking-wider">
                            BUY
                        </span>
                    </button>
                </div>
            )}
        </div>
    );
};
