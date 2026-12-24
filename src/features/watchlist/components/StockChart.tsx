import React, { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "openalgo-charts/indicators";
import "openalgo-charts/draw";
import { env } from "@/config/env";
import {
    PriceAlertModal,
    PriceAlertsModal,
    usePriceAlertsQuery,
    useUpdatePriceAlertMutation,
    type PriceAlertDTO,
} from "@/features/alerts";
import { useAppSelector } from "@/store/hooks";
import { isIndianMarketOpen, type TickListener } from "../services/openAlgoDatafeed";
import { getStockMarketQuote } from "../utils/stockPriceHelper";
import { useLiveStockQuote } from "../hooks/useLiveStockQuote";
import { useFullscreenMode } from "../hooks/useFullscreenMode";
import { useOpenAlgoWidget } from "../hooks/useOpenAlgoWidget";
import "../utils/openAlgoPatches";
import { ChartStatusOverlay } from "./ChartStatusOverlay";
import { ChartOhlcOverlay } from "./ChartOhlcOverlay";

export type { TickListener };

export interface StockChartProps {
    symbol: string;
    exchange?: string;
    stockName?: string;
    isTradable?: boolean;
    stockType?: string;
    onPriceTick?: TickListener;
    onSymbolChange?: (symbol: string, exchange?: string) => void;
    onBuy?: () => void;
    onSell?: () => void;
}

export const StockChart: React.FC<StockChartProps> = ({
    symbol,
    exchange = "NSE",
    stockName,
    isTradable = true,
    stockType,
    onPriceTick,
    onSymbolChange,
    onBuy,
    onSell,
}) => {
    const outerContainerRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const theme = useAppSelector((state) => state.ui.theme);
    const isDark = theme !== "light";
    const userId = useAppSelector((state) => state.auth.user?.id);
    const canTrade = stockType !== "INDEX" && isTradable;

    const { data: alerts = [] } = usePriceAlertsQuery();
    const updateAlertMutation = useUpdatePriceAlertMutation();

    const [alertEditorState, setAlertEditorState] = useState<{
        isOpen: boolean;
        targetPrice: number | null;
        editingAlert: PriceAlertDTO | null;
    }>({
        isOpen: false,
        targetPrice: null,
        editingAlert: null,
    });
    const [isAlertsListOpen, setIsAlertsListOpen] = useState(false);

    const handleOpenCreateAlert = useCallback((targetPrice?: number | null) => {
        setAlertEditorState({
            isOpen: true,
            targetPrice: typeof targetPrice === "number" ? targetPrice : null,
            editingAlert: null,
        });
    }, []);

    const handleOpenAlertsManager = useCallback(() => {
        setIsAlertsListOpen(true);
    }, []);

    const handleUpdateAlertPrice = useCallback(
        (alertId: string, nextPrice: number) => {
            updateAlertMutation.mutate({
                alertId,
                payload: { targetPrice: nextPrice },
            });
        },
        [updateAlertMutation]
    );

    const { isMaximized, isFallbackMaximized, toggleFullscreen } =
        useFullscreenMode(outerContainerRef);

    const {
        topbarElement,
        widgetRoot,
        hoverBar,
        latestBar,
        activeInterval,
        isChartLoading,
        chartError,
        isStaleData,
        isChartEmpty,
        isRetrying,
        handleRetry,
        switchToDailyInterval,
    } = useOpenAlgoWidget({
        containerRef,
        symbol,
        exchange,
        userId,
        isDark,
        canTrade,
        alerts,
        onPriceTick,
        onSymbolChange,
        onOpenCreateAlert: handleOpenCreateAlert,
        onOpenAlertsManager: handleOpenAlertsManager,
        onUpdateAlertPrice: handleUpdateAlertPrice,
    });

    const fallbackQuote = getStockMarketQuote(symbol);
    const liveQuote = useLiveStockQuote(symbol);

    const currentMarketPrice = latestBar
        ? latestBar.close
        : liveQuote.price
        ? liveQuote.price
        : isChartEmpty || chartError
        ? null
        : fallbackQuote.price;

    const isMock = env.MARKET_DATA_PROVIDER === "mock";
    const isMarketActive = isMock || isIndianMarketOpen();

    const hasBid = typeof liveQuote.bidPrice === "number" && liveQuote.bidPrice > 0;
    const hasAsk = typeof liveQuote.askPrice === "number" && liveQuote.askPrice > 0;

    const sellPrice = isMarketActive && hasBid ? liveQuote.bidPrice! : currentMarketPrice;
    const buyPrice = isMarketActive && hasAsk ? liveQuote.askPrice! : currentMarketPrice;
    const spread =
        isMarketActive && hasBid && hasAsk
            ? Math.max(0, liveQuote.askPrice! - liveQuote.bidPrice!).toFixed(2)
            : "0.00";

    return (
        <div
            ref={outerContainerRef}
            className={`w-full h-full min-h-[450px] relative overflow-hidden select-none transition-colors ${
                isDark ? "bg-[#131722]" : "bg-[#ffffff]"
            } ${isFallbackMaximized ? "!fixed !inset-0 !z-[9999] !w-screen !h-screen !m-0 !p-0" : ""}`}
            style={{ width: "100%", height: "100%" }}
        >
            <div
                ref={containerRef}
                className="w-full h-full"
                style={{ width: "100%", height: "100%" }}
            />

            <ChartStatusOverlay
                isDark={isDark}
                symbol={symbol}
                activeInterval={activeInterval}
                isChartLoading={isChartLoading}
                chartError={chartError}
                isChartEmpty={isChartEmpty}
                isRetrying={isRetrying}
                onRetry={handleRetry}
                onSwitchToDaily={switchToDailyInterval}
            />

            {topbarElement &&
                createPortal(
                    <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="oac-btn oac-btn--icon flex items-center justify-center cursor-pointer transition-colors"
                        style={{ order: 91 }}
                        title={
                            isMaximized
                                ? "Exit Fullscreen (Esc)"
                                : "Fullscreen mode (Alt+F)"
                        }
                        aria-label={isMaximized ? "Exit Fullscreen" : "Fullscreen mode"}
                    >
                        <span
                            className="oac-glyph oac-glyph--chrome flex items-center justify-center"
                            aria-hidden="true"
                        >
                            <svg
                                className="w-4 h-4"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                {isMaximized ? (
                                    <>
                                        <path d="M8 3v3a2 2 0 0 1-2 2H3" />
                                        <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
                                        <path d="M3 16h3a2 2 0 0 1 2 2v3" />
                                        <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
                                    </>
                                ) : (
                                    <>
                                        <path d="M3 8V5a2 2 0 0 1 2-2h3" />
                                        <path d="M16 3h3a2 2 0 0 1 2 2v3" />
                                        <path d="M3 16v3a2 2 0 0 0 2 2h3" />
                                        <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
                                    </>
                                )}
                            </svg>
                        </span>
                    </button>,
                    topbarElement
                )}

            <ChartOhlcOverlay
                isDark={isDark}
                symbol={symbol}
                exchange={exchange}
                stockName={stockName}
                activeInterval={activeInterval}
                isStaleData={isStaleData}
                activeBar={hoverBar || latestBar}
                canTrade={canTrade}
                buyPrice={buyPrice}
                sellPrice={sellPrice}
                spread={spread}
                onBuy={onBuy}
                onSell={onSell}
            />

            <PriceAlertModal
                isOpen={alertEditorState.isOpen}
                onClose={() =>
                    setAlertEditorState({
                        isOpen: false,
                        targetPrice: null,
                        editingAlert: null,
                    })
                }
                onReturnToAlerts={() => {
                    setAlertEditorState({
                        isOpen: false,
                        targetPrice: null,
                        editingAlert: null,
                    });
                    setIsAlertsListOpen(true);
                }}
                portalTarget={widgetRoot}
                symbol={symbol}
                exchange={exchange}
                currentPrice={currentMarketPrice}
                initialTargetPrice={alertEditorState.targetPrice}
                editingAlert={alertEditorState.editingAlert}
            />

            <PriceAlertsModal
                isOpen={isAlertsListOpen}
                onClose={() => setIsAlertsListOpen(false)}
                portalTarget={widgetRoot}
                activeSymbol={symbol}
                onCreateNew={() => handleOpenCreateAlert(currentMarketPrice)}
                onEditAlert={(alert) =>
                    setAlertEditorState({
                        isOpen: true,
                        targetPrice: alert.targetPrice,
                        editingAlert: alert,
                    })
                }
                onSelectSymbol={onSymbolChange}
            />
        </div>
    );
};
