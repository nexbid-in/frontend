import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { marketWebSocketService } from "../services/marketWebSocketService";
import type { WatchlistItemDTO } from "../types";

/**
 * Subscribes to real-time `INSTRUMENT_STATUS` WebSocket events and keeps
 * watchlist, catalog, overview, and trading caches synchronized without refresh.
 */
export function useInstrumentStatusSync(enabled: boolean = true): void {
    const queryClient = useQueryClient();

    useEffect(() => {
        if (!enabled) return;

        return marketWebSocketService.onInstrumentStatusChange((event) => {
            queryClient.setQueryData<WatchlistItemDTO[]>(
                QUERY_KEYS.watchlist.user(),
                (prev) => {
                    if (!prev) return prev;
                    return prev.map((item) => {
                        const matches =
                            item.stock.id === event.stockId ||
                            item.stock.symbol.toUpperCase() === event.symbol;
                        if (!matches) return item;
                        return {
                            ...item,
                            stock: {
                                ...item.stock,
                                isActive: event.isActive,
                                isTradable: event.isTradable,
                            },
                        };
                    });
                }
            );

            void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.watchlist.all });
            void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stocks.all });
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.market.overview(event.symbol),
            });
            void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.market.all });

            // Backend cancels pending orders and squares off open MIS positions when trading is disabled
            if (!event.isTradable) {
                void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.orders.all });
                void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.portfolio.all });
                void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.wallet.all });
                void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard.all });
            }
        });
    }, [enabled, queryClient]);
}
