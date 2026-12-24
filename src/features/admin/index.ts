import { lazy, type ComponentType } from "react";

export const AdminLayout = lazy(() =>
    import("./components/AdminLayout").then((m) => ({
        default: m.AdminLayout as ComponentType<Record<string, never>>,
    }))
);
export const AdminDashboardPage = lazy(() =>
    import("./pages/AdminDashboardPage").then((m) => ({ default: m.AdminDashboardPage }))
);
export const AdminUsersPage = lazy(() =>
    import("./pages/AdminUsersPage").then((m) => ({ default: m.AdminUsersPage }))
);
export const AdminOrdersPage = lazy(() =>
    import("./pages/AdminOrdersPage").then((m) => ({ default: m.AdminOrdersPage }))
);
export const AdminStocksPage = lazy(() =>
    import("./pages/AdminStocksPage").then((m) => ({ default: m.AdminStocksPage }))
);
export const AdminFundsPage = lazy(() =>
    import("./pages/AdminFundsPage").then((m) => ({ default: m.AdminFundsPage }))
);
export const AdminBroadcastsPage = lazy(() =>
    import("./pages/AdminBroadcastsPage").then((m) => ({ default: m.AdminBroadcastsPage }))
);
export const AdminSupportPage = lazy(() =>
    import("./pages/AdminSupportPage").then((m) => ({ default: m.AdminSupportPage }))
);
export const AdminCommunityPage = lazy(() =>
    import("./pages/AdminCommunityPage").then((m) => ({ default: m.AdminCommunityPage }))
);

export type * from "./types";
