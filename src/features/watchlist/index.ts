import { lazy } from "react";

export const WatchlistPage = lazy(() =>
    import("./pages/WatchlistPage").then((m) => ({ default: m.WatchlistPage }))
);

export { StockSearchModal } from "./components/StockSearchModal";
export { WatchlistSidebar } from "./components/WatchlistSidebar";
export {
    useWatchlistQuery,
    useAddToWatchlistMutation,
    useRemoveFromWatchlistMutation,
} from "./hooks/useWatchlist";
export { useLiveStockQuote } from "./hooks/useLiveStockQuote";
export { useInstrumentStatusSync } from "./hooks/useInstrumentStatusSync";
export {
    marketWebSocketService,
    type InstrumentStatusEvent,
} from "./services/marketWebSocketService";
export { formatINR } from "./utils/stockPriceHelper";
export { stockService } from "./services/stockService";
export type * from "./types";
