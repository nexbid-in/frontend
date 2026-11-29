import { lazy, Suspense, type ComponentType, type ReactNode } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Spinner } from "@/components/ui";
import { APP_ROUTES } from "@/constants/routes";
import { PrivateRoute, PublicRoute, AdminRoute } from "@/features/auth";

function lazyNamed<TModule, TExport extends ComponentType<Record<string, never>>>(
    loader: () => Promise<TModule>,
    selector: (mod: TModule) => TExport
) {
    return lazy(async () => {
        const mod = await loader();
        return { default: selector(mod) };
    });
}

const MarketingLayout = lazy(() => import("@/features/marketing/components/MarketingLayout"));
const LandingPage = lazy(() => import("@/features/marketing/pages/LandingPage"));
const AboutPage = lazy(() => import("@/features/marketing/pages/AboutPage"));
const ProductsPage = lazy(() => import("@/features/marketing/pages/ProductsPage"));
const PricingPage = lazy(() => import("@/features/marketing/pages/PricingPage"));
const SupportPage = lazy(() => import("@/features/marketing/pages/SupportPage"));

const SignUpPage = lazy(() => import("@/features/auth/pages/SignUpPage"));
const SignInPage = lazy(() => import("@/features/auth/pages/SignInPage"));
const AdminSignInPage = lazy(() => import("@/features/auth/pages/AdminSignInPage"));
const ForgotPasswordPage = lazy(() => import("@/features/auth/pages/ForgotPasswordPage"));
const AccountSuspendedPage = lazy(() => import("@/features/auth/pages/AccountSuspendedPage"));

const AppLayout = lazyNamed(
    () => import("@/features/dashboard/components/AppLayout"),
    (m) => m.AppLayout
);
const DashboardPage = lazyNamed(
    () => import("@/features/dashboard/pages/DashboardPage"),
    (m) => m.DashboardPage
);
const WatchlistPage = lazyNamed(
    () => import("@/features/watchlist/pages/WatchlistPage"),
    (m) => m.WatchlistPage
);
const PortfolioPage = lazyNamed(
    () => import("@/features/trading/pages/PortfolioPage"),
    (m) => m.PortfolioPage
);
const OrdersPage = lazyNamed(
    () => import("@/features/trading/pages/OrdersPage"),
    (m) => m.OrdersPage
);
const FundsPage = lazyNamed(
    () => import("@/features/funds/pages/FundsPage"),
    (m) => m.FundsPage
);
const ProfileLayout = lazyNamed(
    () => import("@/features/profile/components/ProfileLayout"),
    (m) => m.ProfileLayout
);
const PersonalDetailsPage = lazyNamed(
    () => import("@/features/profile/pages/PersonalDetailsPage"),
    (m) => m.PersonalDetailsPage
);
const PnLStatementPage = lazyNamed(
    () => import("@/features/trading/pages/PnLStatementPage"),
    (m) => m.PnLStatementPage
);
const TradeBookPage = lazyNamed(
    () => import("@/features/trading/pages/TradeBookPage"),
    (m) => m.TradeBookPage
);
const JournalPage = lazyNamed(
    () => import("@/features/profile/pages/JournalPage"),
    (m) => m.JournalPage
);
const MyTicketsPage = lazyNamed(
    () => import("@/features/profile/pages/MyTicketsPage"),
    (m) => m.MyTicketsPage
);

const AdminLayout = lazyNamed(
    () => import("@/features/admin/components/AdminLayout"),
    (m) => m.AdminLayout as ComponentType<Record<string, never>>
);
const AdminDashboardPage = lazyNamed(
    () => import("@/features/admin/pages/AdminDashboardPage"),
    (m) => m.AdminDashboardPage
);
const AdminUsersPage = lazyNamed(
    () => import("@/features/admin/pages/AdminUsersPage"),
    (m) => m.AdminUsersPage
);
const AdminStocksPage = lazyNamed(
    () => import("@/features/admin/pages/AdminStocksPage"),
    (m) => m.AdminStocksPage
);
const AdminOrdersPage = lazyNamed(
    () => import("@/features/admin/pages/AdminOrdersPage"),
    (m) => m.AdminOrdersPage
);

function RouteLoadingFallback() {
    return (
        <div className="flex h-full min-h-[240px] w-full items-center justify-center">
            <Spinner size="lg" className="text-primary-green" />
        </div>
    );
}

function withSuspense(node: ReactNode) {
    return <Suspense fallback={<RouteLoadingFallback />}>{node}</Suspense>;
}

const router = createBrowserRouter([
    {
        element: <PublicRoute />,
        children: [
            {
                path: APP_ROUTES.USER.HOME,
                element: withSuspense(<MarketingLayout />),
                children: [
                    { index: true, element: withSuspense(<LandingPage />) },
                    { path: APP_ROUTES.USER.ABOUT.replace("/", ""), element: withSuspense(<AboutPage />) },
                    { path: APP_ROUTES.USER.PRODUCTS.replace("/", ""), element: withSuspense(<ProductsPage />) },
                    { path: APP_ROUTES.USER.PRICING.replace("/", ""), element: withSuspense(<PricingPage />) },
                    { path: APP_ROUTES.USER.SUPPORT.replace("/", ""), element: withSuspense(<SupportPage />) },
                ],
            },
            {
                path: APP_ROUTES.USER.SIGN_UP,
                element: withSuspense(<SignUpPage />),
            },
            {
                path: APP_ROUTES.USER.SIGN_IN,
                element: withSuspense(<SignInPage />),
            },
            {
                path: APP_ROUTES.ADMIN.SIGN_IN,
                element: withSuspense(<AdminSignInPage />),
            },
            {
                path: APP_ROUTES.USER.FORGOT_PASSWORD,
                element: withSuspense(<ForgotPasswordPage />),
            },
            {
                path: APP_ROUTES.USER.ACCOUNT_SUSPENDED,
                element: withSuspense(<AccountSuspendedPage />),
            },
        ],
    },
    {
        path: APP_ROUTES.USER.DASHBOARD,
        element: <PrivateRoute />,
        children: [
            {
                element: withSuspense(<AppLayout />),
                children: [
                    { index: true, element: withSuspense(<DashboardPage />) },
                    { path: "watchlist", element: withSuspense(<WatchlistPage />) },
                    { path: "portfolio", element: withSuspense(<PortfolioPage />) },
                    { path: "orders", element: withSuspense(<OrdersPage />) },
                    { path: "funds", element: withSuspense(<FundsPage />) },
                    {
                        path: "profile",
                        element: withSuspense(<ProfileLayout />),
                        children: [
                            { index: true, element: withSuspense(<PersonalDetailsPage />) },
                            { path: "pnl", element: withSuspense(<PnLStatementPage />) },
                            { path: "trade-book", element: withSuspense(<TradeBookPage />) },
                            { path: "journal", element: withSuspense(<JournalPage />) },
                            { path: "tickets", element: withSuspense(<MyTicketsPage />) },
                        ],
                    },
                ],
            },
        ],
    },
    {
        element: <AdminRoute />,
        children: [
            {
                element: withSuspense(<AdminLayout />),
                children: [
                    {
                        path: APP_ROUTES.ADMIN.DASHBOARD,
                        element: withSuspense(<AdminDashboardPage />),
                    },
                    {
                        path: APP_ROUTES.ADMIN.USERS,
                        element: withSuspense(<AdminUsersPage />),
                    },
                    {
                        path: APP_ROUTES.ADMIN.STOCKS,
                        element: withSuspense(<AdminStocksPage />),
                    },
                    {
                        path: APP_ROUTES.ADMIN.ORDERS,
                        element: withSuspense(<AdminOrdersPage />),
                    },
                ],
            },
        ],
    },
]);

export function AppRoutes() {
    return <RouterProvider router={router} />;
}
