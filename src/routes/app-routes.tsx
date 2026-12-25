import { Suspense, type ReactNode } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Spinner } from "@/components/ui";
import { NotFoundPage } from "@/pages";
import { APP_ROUTES } from "@/constants/routes";
import {
    AccountSuspendedPage,
    AdminRoute,
    AdminSignInPage,
    ForgotPasswordPage,
    PrivateRoute,
    PublicRoute,
    SignInPage,
    SignUpPage,
} from "@/features/auth";
import {
    AboutPage,
    LandingPage,
    MarketingLayout,
    PricingPage,
    ProductsPage,
    SupportPage,
} from "@/features/marketing";
import { AppLayout, DashboardPage } from "@/features/dashboard";
import { WatchlistPage } from "@/features/watchlist";
import { OrdersPage, PnLStatementPage, PortfolioPage, TradeBookPage } from "@/features/trading";
import { FundsPage } from "@/features/funds";
import { CommunityPage } from "@/features/community";
import { JournalPage, MyTicketsPage, PersonalDetailsPage, ProfileLayout } from "@/features/profile";
import {
    AdminBroadcastsPage,
    AdminCommunityPage,
    AdminDashboardPage,
    AdminFundsPage,
    AdminLayout,
    AdminOrdersPage,
    AdminStocksPage,
    AdminSupportPage,
    AdminUsersPage,
} from "@/features/admin";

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
        errorElement: <NotFoundPage />,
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
        errorElement: <NotFoundPage />,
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
        path: APP_ROUTES.USER.COMMUNITY,
        element: <PrivateRoute allowAdmin />,
        errorElement: <NotFoundPage />,
        children: [
            {
                index: true,
                element: withSuspense(<CommunityPage />),
            },
        ],
    },
    {
        element: <AdminRoute />,
        errorElement: <NotFoundPage />,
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
                    {
                        path: APP_ROUTES.ADMIN.FUNDS,
                        element: withSuspense(<AdminFundsPage />),
                    },
                    {
                        path: APP_ROUTES.ADMIN.BROADCASTS,
                        element: withSuspense(<AdminBroadcastsPage />),
                    },
                    {
                        path: APP_ROUTES.ADMIN.SUPPORT,
                        element: withSuspense(<AdminSupportPage />),
                    },
                    {
                        path: APP_ROUTES.ADMIN.COMMUNITY,
                        element: withSuspense(<AdminCommunityPage />),
                    },
                ],
            },
        ],
    },
    {
        path: "*",
        element: <NotFoundPage />,
    },
]);

export function AppRoutes() {
    return <RouterProvider router={router} />;
}
