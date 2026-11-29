import type { FC } from "react";
import { Spinner } from "@/components/ui";

export interface ChartStatusOverlayProps {
    isDark: boolean;
    symbol: string;
    activeInterval: string;
    isChartLoading: boolean;
    chartError: string | null;
    isChartEmpty: boolean;
    isRetrying: boolean;
    onRetry: () => void;
    onSwitchToDaily: () => void;
}

const RetryArrowIcon: FC = () => (
    <svg
        className="w-3.5 h-3.5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
    </svg>
);

/**
 * Renders the chart's blocking loading ring, hard error card with retry action,
 * and empty-timeframe prompt overlay.
 */
export const ChartStatusOverlay: FC<ChartStatusOverlayProps> = ({
    isDark,
    symbol,
    activeInterval,
    isChartLoading,
    chartError,
    isChartEmpty,
    isRetrying,
    onRetry,
    onSwitchToDaily,
}) => {
    return (
        <>
            {(isChartLoading || chartError) && (
                <div
                    className={`absolute inset-0 z-40 flex items-center justify-center select-none backdrop-blur-xs transition-colors duration-150 ${
                        isDark ? "bg-[#131722]/90" : "bg-white/90"
                    }`}
                >
                    {isChartLoading && !chartError ? (
                        <Spinner
                            variant="ring"
                            size="xl"
                            className="w-10 h-10 border-3 border-emerald-500/20 border-t-emerald-500 animate-in fade-in duration-150"
                        />
                    ) : (
                        <div
                            className={`flex flex-col items-center justify-center p-6 rounded-2xl border shadow-2xl max-w-sm w-full mx-4 text-center ${
                                isDark
                                    ? "bg-[#1e222d] border-white/10 text-white"
                                    : "bg-white border-gray-200 text-gray-900"
                            }`}
                        >
                            <div className="w-11 h-11 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 mb-3">
                                <svg
                                    className="w-5 h-5"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <circle cx="12" cy="12" r="10" />
                                    <line x1="12" y1="8" x2="12" y2="12" />
                                    <line x1="12" y1="16" x2="12.01" y2="16" />
                                </svg>
                            </div>

                            <h3 className="text-sm font-semibold mb-1">Unable to Load Chart</h3>
                            <p className="text-xs text-[#787b86] mb-4 leading-relaxed">
                                {chartError || "Failed to retrieve market candles for this stock."}
                            </p>

                            <button
                                type="button"
                                disabled={isRetrying}
                                onClick={onRetry}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-75 disabled:cursor-wait active:scale-95 transition-all shadow-md cursor-pointer"
                            >
                                {isRetrying ? (
                                    <>
                                        <Spinner size="sm" />
                                        <span>Retrying...</span>
                                    </>
                                ) : (
                                    <>
                                        <RetryArrowIcon />
                                        <span>Retry Loading</span>
                                    </>
                                )}
                            </button>
                        </div>
                    )}
                </div>
            )}

            {isChartEmpty && !isChartLoading && !chartError && (
                <div className="absolute inset-0 z-30 flex items-center justify-center select-none pointer-events-none">
                    <div
                        className={`flex flex-col items-center justify-center p-6 rounded-2xl border shadow-xl max-w-sm w-full mx-4 text-center pointer-events-auto animate-in fade-in zoom-in-95 duration-150 ${
                            isDark
                                ? "bg-[#1e222d]/95 border-white/10 text-white"
                                : "bg-white/95 border-gray-200 text-gray-900"
                        }`}
                    >
                        <div className="w-12 h-12 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-3">
                            <svg
                                className="w-6 h-6"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <line x1="18" y1="20" x2="18" y2="10" />
                                <line x1="12" y1="20" x2="12" y2="4" />
                                <line x1="6" y1="20" x2="6" y2="14" />
                            </svg>
                        </div>
                        <h3 className="text-sm font-semibold mb-1">No Trading Data for {symbol}</h3>
                        <p className="text-xs text-[#787b86] mb-2 leading-relaxed">
                            There are no historical trades recorded for the {activeInterval} timeframe.
                        </p>
                        <p className="text-[11px] text-[#787b86]/80 mb-4">
                            Try switching to a higher timeframe like 1D or check another symbol.
                        </p>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={onSwitchToDaily}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 active:scale-95 transition-all shadow-md cursor-pointer"
                            >
                                <span>Switch to 1D</span>
                            </button>
                            <button
                                type="button"
                                disabled={isRetrying}
                                onClick={onRetry}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#787b86] hover:text-white bg-white/5 hover:bg-white/10 disabled:opacity-60 disabled:cursor-wait active:scale-95 transition-all cursor-pointer"
                            >
                                {isRetrying ? (
                                    <>
                                        <Spinner size="sm" />
                                        <span>Checking...</span>
                                    </>
                                ) : (
                                    <>
                                        <RetryArrowIcon />
                                        <span>Check Again</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
