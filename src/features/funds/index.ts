import { lazy } from "react";

export const FundsPage = lazy(() =>
    import("./pages/FundsPage").then((m) => ({ default: m.FundsPage }))
);

export { useWalletOverview } from "./hooks/useWalletOverview";
export type * from "./types";
