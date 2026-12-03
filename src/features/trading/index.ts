import { lazy } from "react";

export const OrdersPage = lazy(() =>
    import("./pages/OrdersPage").then((m) => ({ default: m.OrdersPage }))
);
export const PortfolioPage = lazy(() =>
    import("./pages/PortfolioPage").then((m) => ({ default: m.PortfolioPage }))
);
export const PnLStatementPage = lazy(() =>
    import("./pages/PnLStatementPage").then((m) => ({ default: m.PnLStatementPage }))
);
export const TradeBookPage = lazy(() =>
    import("./pages/TradeBookPage").then((m) => ({ default: m.TradeBookPage }))
);

export { OrderPlacementModal } from "./components/OrderPlacementModal";
export { DateRangePicker } from "./components/pnl/DateRangePicker";
export { FilterSelect, type FilterSelectOption } from "./components/pnl/FilterSelect";
export { usePortfolioLiveData } from "./hooks/usePortfolioLiveData";
export { useMarketStatusQuery } from "./hooks/useTrading";
export type * from "./types";
