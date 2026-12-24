import { useState, useMemo, useCallback, useEffect } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
    useWatchlistQuery,
    useAddToWatchlistMutation,
    useRemoveFromWatchlistMutation,
} from "../hooks/useWatchlist";
import { stockService } from "../services/stockService";
import { WatchlistSidebar } from "../components/WatchlistSidebar";
import { StockChart } from "../components/StockChart";
import { StockOverviewPanel } from "../components/StockOverviewPanel";
import type { WatchlistItemDTO } from "../types";
import { useAppSelector } from "@/store/hooks";
import { OrderPlacementModal } from "@/features/trading";
import { QUERY_KEYS } from "@/constants/queryKeys";

export function WatchlistPage() {
    const { data: watchlistItems = [], isLoading } = useWatchlistQuery();
    const addMutation = useAddToWatchlistMutation();
    const removeMutation = useRemoveFromWatchlistMutation();

    const userId = useAppSelector((state) => state.auth.user?.id);
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const querySymbol = searchParams.get("symbol")?.trim().toUpperCase() || undefined;
    const stateSymbol = (location.state as { symbol?: string } | null)?.symbol?.trim().toUpperCase();
    const deepLinkSymbol = querySymbol || stateSymbol;
    const lastStockStorageKey = userId ? `nexbid_last_stock_${userId}` : "nexbid_last_stock_guest";

    const [prevUserId, setPrevUserId] = useState(userId);
    const [selectedStockId, setSelectedStockId] = useState<string | null>(() => {
        if (deepLinkSymbol) return deepLinkSymbol;
        if (typeof window === "undefined") return null;
        try {
            return localStorage.getItem(lastStockStorageKey);
        } catch {
            return null;
        }
    });

    if (prevUserId !== userId) {
        setPrevUserId(userId);
        const savedStock = typeof window !== "undefined" ? localStorage.getItem(lastStockStorageKey) : null;
        setSelectedStockId(deepLinkSymbol || savedStock);
    }

    const [prevDeepLinkSymbol, setPrevDeepLinkSymbol] = useState(deepLinkSymbol);
    if (prevDeepLinkSymbol !== deepLinkSymbol) {
        setPrevDeepLinkSymbol(deepLinkSymbol);
        if (deepLinkSymbol) {
            setSelectedStockId(deepLinkSymbol);
        }
    }

    const [activeViewMode, setActiveViewMode] = useState<"chart" | "overview">("chart");

    const [orderModal, setOrderModal] = useState<{
        isOpen: boolean;
        type: "BUY" | "SELL";
        item: WatchlistItemDTO | null;
    }>({
        isOpen: false,
        type: "BUY",
        item: null,
    });

    const isDeepLinkInWatchlist = useMemo(() => {
        if (!deepLinkSymbol) return true;
        return watchlistItems.some(
            (item) =>
                item.stock.symbol.toUpperCase() === deepLinkSymbol ||
                item.stock.id === deepLinkSymbol
        );
    }, [watchlistItems, deepLinkSymbol]);

    const { data: previewSearchData } = useQuery({
        queryKey: QUERY_KEYS.stocks.search(deepLinkSymbol ?? ""),
        queryFn: () =>
            stockService.searchInstruments({ query: deepLinkSymbol, limit: 10 }),
        enabled: Boolean(deepLinkSymbol) && !isLoading && !isDeepLinkInWatchlist,
        staleTime: 1000 * 60 * 5,
    });

    const previewStockItem = useMemo<WatchlistItemDTO | null>(() => {
        if (!deepLinkSymbol || isDeepLinkInWatchlist || !previewSearchData?.stocks) {
            return null;
        }
        const exact =
            previewSearchData.stocks.find(
                (s) => s.symbol.toUpperCase() === deepLinkSymbol
            ) ?? previewSearchData.stocks[0];
        if (!exact) return null;
        return {
            id: `preview-${exact.id}`,
            stock: exact,
        };
    }, [deepLinkSymbol, isDeepLinkInWatchlist, previewSearchData]);

    const activeItem = useMemo(() => {
        const targetId =
            selectedStockId ||
            (typeof window !== "undefined" ? localStorage.getItem(lastStockStorageKey) : null);

        if (targetId) {
            const upperTarget = targetId.toUpperCase();
            const found = watchlistItems.find(
                (item) =>
                    item.stock.id === targetId ||
                    item.stock.symbol.toUpperCase() === upperTarget
            );
            if (found) return found;
            if (
                previewStockItem &&
                (previewStockItem.stock.symbol.toUpperCase() === upperTarget ||
                    previewStockItem.stock.id === targetId)
            ) {
                return previewStockItem;
            }
        }

        if (previewStockItem) return previewStockItem;
        return watchlistItems[0] ?? null;
    }, [watchlistItems, previewStockItem, selectedStockId, lastStockStorageKey]);

    useEffect(() => {
        if (activeItem && typeof window !== "undefined") {
            try {
                localStorage.setItem(lastStockStorageKey, activeItem.stock.id);
            } catch (err) {
                console.warn("Failed to persist active stock:", err);
            }
        }
    }, [activeItem, lastStockStorageKey]);

    const handleSelectStock = (item: WatchlistItemDTO) => {
        setSelectedStockId(item.stock.id);
        try {
            localStorage.setItem(lastStockStorageKey, item.stock.id);
        } catch (err) {
            console.warn("Failed to save last visited stock:", err);
        }
    };

    const handleOpenChart = (item: WatchlistItemDTO) => {
        setSelectedStockId(item.stock.id);
        setActiveViewMode("chart");
        requestAnimationFrame(() => {
            window.dispatchEvent(new Event("resize"));
        });
        try {
            localStorage.setItem(lastStockStorageKey, item.stock.id);
        } catch (err) {
            console.warn("Failed to save last visited stock:", err);
        }
    };

    const handleChartSymbolChange = useCallback(
        (newSymbol: string) => {
            const found = watchlistItems.find(
                (item) => item.stock.symbol.toUpperCase() === newSymbol.toUpperCase()
            );
            if (found) {
                setSelectedStockId(found.stock.id);
            }
        },
        [watchlistItems]
    );

    const handleOpenOverview = (item: WatchlistItemDTO) => {
        setSelectedStockId(item.stock.id);
        setActiveViewMode("overview");
        try {
            localStorage.setItem(lastStockStorageKey, item.stock.id);
        } catch (err) {
            console.warn("Failed to save last visited stock:", err);
        }
    };

    const handleBuy = (item: WatchlistItemDTO) => {
        if (!item.stock.isActive || !item.stock.isTradable || item.stock.type === "INDEX") return;
        setOrderModal({
            isOpen: true,
            type: "BUY",
            item,
        });
    };

    const handleSell = (item: WatchlistItemDTO) => {
        if (!item.stock.isActive || !item.stock.isTradable || item.stock.type === "INDEX") return;
        setOrderModal({
            isOpen: true,
            type: "SELL",
            item,
        });
    };

    const handleAddStock = async (stockId: string) => {
        if (activeItem && !selectedStockId) {
            setSelectedStockId(activeItem.stock.id);
        }
        await addMutation.mutateAsync(stockId);
    };

    const handleDeleteStock = async (stockId: string) => {
        if (selectedStockId === stockId && typeof window !== "undefined") {
            try {
                localStorage.removeItem(lastStockStorageKey);
            } catch (err) {
                console.warn("Failed to clear deleted stock from storage:", err);
            }
        }
        try {
            await removeMutation.mutateAsync(stockId);
        } catch {
        }
    };

    return (
        <div className="flex flex-col lg:flex-row h-full p-2 gap-2 overflow-hidden">
            <WatchlistSidebar
                items={watchlistItems}
                isLoading={isLoading}
                selectedStockId={activeItem ? activeItem.stock.id : null}
                onSelectStock={handleSelectStock}
                onOpenChart={handleOpenChart}
                onOpenOverview={handleOpenOverview}
                onBuy={handleBuy}
                onSell={handleSell}
                onAddStock={handleAddStock}
                onDeleteStock={handleDeleteStock}
                isAdding={addMutation.isPending}
                isDeleting={removeMutation.isPending}
            />

            <main className="flex-1 bg-dash-panel border border-dash-border rounded-md flex flex-col h-full overflow-hidden">
                {activeItem ? (
                    <div className="w-full h-full overflow-hidden relative">
                        <div
                            className={`w-full h-full transition-opacity duration-150 ${
                                activeViewMode === "chart"
                                    ? "opacity-100 z-10"
                                    : "opacity-0 z-0 pointer-events-none absolute inset-0"
                            }`}
                        >
                            <StockChart
                                symbol={activeItem.stock.symbol}
                                exchange={activeItem.stock.exchange}
                                stockName={activeItem.stock.name}
                                isTradable={activeItem.stock.isActive && activeItem.stock.isTradable}
                                stockType={activeItem.stock.type}
                                onSymbolChange={handleChartSymbolChange}
                                onBuy={() => handleBuy(activeItem)}
                                onSell={() => handleSell(activeItem)}
                            />
                        </div>

                        <div
                            className={`w-full h-full transition-opacity duration-150 ${
                                activeViewMode === "overview"
                                    ? "opacity-100 z-10"
                                    : "opacity-0 z-0 pointer-events-none absolute inset-0"
                            }`}
                        >
                            <StockOverviewPanel
                                item={activeItem}
                                onOpenChart={handleOpenChart}
                                onBuy={handleBuy}
                                onSell={handleSell}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-dash-text-muted space-y-3">
                        <div className="w-14 h-14 rounded-full bg-dash-card flex items-center justify-center text-dash-text-muted border border-dash-border">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
                                <circle cx="12" cy="12" r="10" />
                                <path d="M8 12h8" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-dash-text">No Stock Selected</h3>
                            <p className="text-xs text-dash-text-muted mt-1 max-w-sm">
                                Search and add Indian stocks to your watchlist on the left to start viewing live charts and placing trades.
                            </p>
                        </div>
                    </div>
                )}
            </main>

            {orderModal.isOpen && orderModal.item && (
                <OrderPlacementModal
                    isOpen={orderModal.isOpen}
                    onClose={() => setOrderModal({ isOpen: false, type: "BUY", item: null })}
                    initialSymbol={orderModal.item.stock.symbol}
                    initialSide={orderModal.type}
                    initialExchange={orderModal.item.stock.exchange}
                    stockName={orderModal.item.stock.name}
                />
            )}
        </div>
    );
}
