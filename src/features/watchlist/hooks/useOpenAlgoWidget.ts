import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { createWidget, type Widget } from "openalgo-charts/widget";
import type { Bar } from "openalgo-charts";
import {
    NexbidOpenAlgoDataFeed,
    type TickListener,
    type DataFeedStatus,
} from "../services/openAlgoDatafeed";
import {
    configureTradingViewLegendLayout,
    enforceChartPriceFormatters,
    standardPriceFormatter,
    syncVolumeIndicatorLegend,
} from "../utils/openAlgoPatches";

export interface UseOpenAlgoWidgetParams {
    containerRef: RefObject<HTMLDivElement | null>;
    symbol: string;
    exchange: string;
    userId?: string;
    isDark: boolean;
    canTrade: boolean;
    onPriceTick?: TickListener;
    onSymbolChange?: (symbol: string, exchange?: string) => void;
}

/**
 * Owns OpenAlgo Charts widget lifecycle, DataFeed wiring, loading/error watchdog state,
 * symbol/theme synchronization, and topbar portal target discovery.
 */
export function useOpenAlgoWidget({
    containerRef,
    symbol,
    exchange,
    userId,
    isDark,
    canTrade,
    onPriceTick,
    onSymbolChange,
}: UseOpenAlgoWidgetParams) {
    const widgetRef = useRef<Widget | null>(null);
    const datafeedRef = useRef<NexbidOpenAlgoDataFeed | null>(null);

    const isDarkRef = useRef(isDark);
    useEffect(() => {
        isDarkRef.current = isDark;
    }, [isDark]);

    const activeSymbolRef = useRef(symbol.toUpperCase());
    const activeExchangeRef = useRef(exchange.toUpperCase());

    const canTradeRef = useRef(canTrade);
    useEffect(() => {
        canTradeRef.current = canTrade;
        configureTradingViewLegendLayout(widgetRef.current, canTrade);
    }, [canTrade]);

    const [hoverBar, setHoverBar] = useState<Bar | null>(null);
    const [latestBar, setLatestBar] = useState<Bar | null>(null);
    const latestBarRef = useRef<Bar | null>(null);
    const isHoveringPastBarRef = useRef<boolean>(false);
    const [activeInterval, setActiveInterval] = useState<string>("15m");

    const [isChartLoading, setIsChartLoading] = useState<boolean>(true);
    const [chartError, setChartError] = useState<string | null>(null);
    const [isStaleData, setIsStaleData] = useState<boolean>(false);
    const [isChartEmpty, setIsChartEmpty] = useState<boolean>(false);
    const [isRetrying, setIsRetrying] = useState<boolean>(false);
    const isRetryingRef = useRef<boolean>(false);

    const [topbarElement, setTopbarElement] = useState<HTMLElement | null>(null);

    // Adjust bar & loading states during render when symbol prop changes
    const [prevSymbol, setPrevSymbol] = useState(symbol);
    if (prevSymbol !== symbol) {
        setPrevSymbol(symbol);
        setHoverBar(null);
        setLatestBar(null);
        setIsChartLoading(true);
        setChartError(null);
        setIsStaleData(false);
        setIsChartEmpty(false);
        setIsRetrying(false);
    }

    useEffect(() => {
        isRetryingRef.current = false;
        latestBarRef.current = null;
        isHoveringPastBarRef.current = false;
    }, [symbol]);

    const onPriceTickRef = useRef(onPriceTick);
    useEffect(() => {
        onPriceTickRef.current = onPriceTick;
        if (datafeedRef.current) {
            datafeedRef.current.setOnTickCallback(onPriceTick);
        }
    }, [onPriceTick]);

    const onSymbolChangeRef = useRef(onSymbolChange);
    useEffect(() => {
        onSymbolChangeRef.current = onSymbolChange;
    }, [onSymbolChange]);

    // Watchdog timeout: Show clean error with retry option if request hangs (>12s)
    useEffect(() => {
        if (!isChartLoading) return;
        const timer = window.setTimeout(() => {
            if (isChartLoading) {
                setIsChartLoading(false);
                setChartError(
                    "Market data request timed out. Please check your connection and retry."
                );
            }
        }, 12000);
        return () => window.clearTimeout(timer);
    }, [isChartLoading, symbol]);

    const handleRetry = useCallback(() => {
        if (isRetryingRef.current) return;
        isRetryingRef.current = true;
        setIsRetrying(true);
        const minDelayPromise = new Promise((resolve) => setTimeout(resolve, 500));

        if (datafeedRef.current) {
            datafeedRef.current.clearCache(activeSymbolRef.current);
        }
        if (widgetRef.current) {
            try {
                const w = widgetRef.current as Widget & { reload?: () => Promise<void> };
                if (typeof w.reload === "function") {
                    Promise.allSettled([w.reload(), minDelayPromise]).finally(() => {
                        isRetryingRef.current = false;
                        setIsRetrying(false);
                    });
                } else {
                    w.setSymbol(activeSymbolRef.current, activeExchangeRef.current);
                    void minDelayPromise.then(() => {
                        isRetryingRef.current = false;
                        setIsRetrying(false);
                    });
                }
                enforceChartPriceFormatters(widgetRef.current);
            } catch (err) {
                console.warn("[StockChart] Error retrying chart load:", err);
                void minDelayPromise.then(() => {
                    isRetryingRef.current = false;
                    setIsRetrying(false);
                });
            }
        } else {
            void minDelayPromise.then(() => {
                isRetryingRef.current = false;
                setIsRetrying(false);
            });
        }
    }, []);

    const switchToDailyInterval = useCallback(() => {
        if (widgetRef.current) {
            widgetRef.current.setInterval("1D");
            setActiveInterval("1D");
        }
    }, []);

    useEffect(() => {
        let isCancelled = false;
        let animationFrameId: number | null = null;

        const initChart = () => {
            const container = containerRef.current;
            if (!container || isCancelled) return;

            if (container.clientWidth === 0 || container.clientHeight === 0) {
                animationFrameId = requestAnimationFrame(initChart);
                return;
            }

            if (widgetRef.current) {
                try {
                    widgetRef.current.destroy();
                } catch (e) {
                    console.warn("[StockChart] Previous widget destroy notice:", e);
                }
                widgetRef.current = null;
            }
            container.replaceChildren();

            const feed = new NexbidOpenAlgoDataFeed(onPriceTickRef.current);
            feed.setOnBarListener((bar) => {
                latestBarRef.current = bar;
                setLatestBar(bar);
                syncVolumeIndicatorLegend(
                    widgetRef.current,
                    bar,
                    isHoveringPastBarRef.current
                );
            });
            feed.setOnStatusListener((status: DataFeedStatus) => {
                if (status.symbol === activeSymbolRef.current) {
                    if (status.isLoading) {
                        if (!isRetryingRef.current) {
                            setIsChartLoading(true);
                            setChartError(null);
                        }
                        return;
                    }

                    setIsChartLoading(false);
                    setChartError(status.error);
                    setIsStaleData(Boolean(status.isStale));
                    setIsChartEmpty(!status.error && status.barCount === 0);
                    if (!status.error) {
                        enforceChartPriceFormatters(widgetRef.current);
                        configureTradingViewLegendLayout(widgetRef.current, canTradeRef.current);
                        if (latestBarRef.current) {
                            syncVolumeIndicatorLegend(
                                widgetRef.current,
                                latestBarRef.current,
                                isHoveringPastBarRef.current
                            );
                        }
                    }
                }
            });
            datafeedRef.current = feed;

            try {
                const widget = createWidget(container, {
                    feed,
                    symbol: activeSymbolRef.current,
                    exchange: activeExchangeRef.current,
                    interval: "15m",
                    lookbackBars: 2500,
                    theme: isDarkRef.current ? "dark" : "light",
                    timezone: "Asia/Kolkata",
                    branding: false,
                    persist: userId ? `nexbid-${userId}` : "nexbid-guest",
                    mobile: "auto",
                    topbar: true,
                    rail: true,
                    bottombar: true,
                    statusline: false,
                    panels: false,
                    indicators: true,
                    typingNavigation: false,
                    priceFormatter: standardPriceFormatter,
                    priceScale: {
                        minPrecision: 2,
                        minMove: 0.05,
                    },
                    legendOffset: { top: canTradeRef.current ? 80 : 34, left: 8 },
                } as Parameters<typeof createWidget>[1]);

                enforceChartPriceFormatters(widget);
                configureTradingViewLegendLayout(widget, canTradeRef.current);

                widgetRef.current = widget;

                const topbar = container.querySelector<HTMLElement>(".oac-topbar");
                if (topbar) {
                    const iconButtons = topbar.querySelectorAll<HTMLElement>(".oac-btn--icon");
                    iconButtons.forEach((btn) => {
                        const title = (btn.getAttribute("title") || btn.getAttribute("aria-label") || "").toLowerCase();
                        const innerHTML = btn.innerHTML.toLowerCase();
                        if (title.includes("settings") || innerHTML.includes("settings")) {
                            btn.style.order = "90";
                        } else if (title.includes("capture") || innerHTML.includes("camera") || innerHTML.includes("capture")) {
                            btn.style.order = "92";
                        }
                    });
                    setTopbarElement(topbar);
                }

                widget.on("symbol", (ev) => {
                    if (ev && typeof ev.symbol === "string") {
                        const newSym = ev.symbol.toUpperCase();
                        const newExch = typeof ev.exchange === "string" ? ev.exchange.toUpperCase() : "NSE";
                        activeSymbolRef.current = newSym;
                        activeExchangeRef.current = newExch;
                        setHoverBar(null);
                        setLatestBar(null);
                        latestBarRef.current = null;
                        isHoveringPastBarRef.current = false;
                        setIsChartLoading(true);
                        setChartError(null);
                        setIsStaleData(false);
                        setIsChartEmpty(false);
                        setIsRetrying(false);
                        isRetryingRef.current = false;
                        enforceChartPriceFormatters(widget);
                        configureTradingViewLegendLayout(widget, canTradeRef.current);
                        onSymbolChangeRef.current?.(newSym, newExch);
                    }
                });

                widget.on("interval", (ev) => {
                    if (ev && typeof ev.interval === "string") {
                        setActiveInterval(ev.interval);
                    }
                });

                widget.chart.on("crosshair:move", (ev) => {
                    if (ev && ev.bar) {
                        setHoverBar(ev.bar);
                        const isPast = Boolean(
                            latestBarRef.current && ev.bar.time < latestBarRef.current.time
                        );
                        isHoveringPastBarRef.current = isPast;
                        if (!isPast) {
                            syncVolumeIndicatorLegend(widget, latestBarRef.current, false);
                        }
                    } else {
                        setHoverBar(null);
                        isHoveringPastBarRef.current = false;
                        syncVolumeIndicatorLegend(widget, latestBarRef.current, false);
                    }
                });
            } catch (err) {
                console.error("[StockChart] Failed to initialize OpenAlgo widget:", err);
            }
        };

        initChart();

        return () => {
            isCancelled = true;
            if (animationFrameId !== null) {
                cancelAnimationFrame(animationFrameId);
            }

            setTopbarElement(null);

            if (widgetRef.current) {
                try {
                    widgetRef.current.destroy();
                } catch (e) {
                    console.warn("[StockChart] Error on unmount widget destroy:", e);
                }
                widgetRef.current = null;
            }

            if (datafeedRef.current) {
                datafeedRef.current.destroy();
                datafeedRef.current = null;
            }
        };
    }, [containerRef, userId]);

    useEffect(() => {
        const sym = symbol.toUpperCase().trim();
        const exch = (exchange || "NSE").toUpperCase().trim();

        if (
            widgetRef.current &&
            (activeSymbolRef.current !== sym || activeExchangeRef.current !== exch)
        ) {
            activeSymbolRef.current = sym;
            activeExchangeRef.current = exch;
            try {
                widgetRef.current.setSymbol(sym, exch);
                enforceChartPriceFormatters(widgetRef.current);
            } catch (err) {
                console.warn("[StockChart] Error calling setSymbol on widget:", err);
            }
        }
    }, [symbol, exchange]);

    useEffect(() => {
        if (widgetRef.current) {
            try {
                widgetRef.current.setTheme(isDark ? "dark" : "light");
            } catch (err) {
                console.warn("[StockChart] Error switching theme on widget:", err);
            }
        }
    }, [isDark]);

    return {
        topbarElement,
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
    };
}
