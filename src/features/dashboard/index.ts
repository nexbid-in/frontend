import { lazy } from "react";

export const AppLayout = lazy(() =>
    import("./components/AppLayout").then((m) => ({ default: m.AppLayout }))
);
export const DashboardPage = lazy(() =>
    import("./pages/DashboardPage").then((m) => ({ default: m.DashboardPage }))
);
export { UserMenuDropdown } from "./components/UserMenuDropdown";

export type * from "./types";
