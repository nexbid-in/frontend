import { APP_ROUTES } from "@/constants/routes";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAppSelector, useAppDispatch } from "@/store/hooks";

import { hideToast, showToast } from "@/store/uiSlice";
import { Toast, ConfirmModal } from "@/components/ui";
import { NavbarNiftyTicker } from "./NavbarNiftyTicker";
import { NavbarMarginAvailable } from "./NavbarMarginAvailable";
import { UserMenuDropdown } from "./UserMenuDropdown";
import { NotificationBell } from "@/features/notifications";
import {
    StockSearchModal,
    useWatchlistQuery,
    useAddToWatchlistMutation,
    useRemoveFromWatchlistMutation,
    useInstrumentStatusSync,
} from "@/features/watchlist";

import { useState, useEffect, useRef, useMemo } from "react";
import { useScrollToTopOnRouteChange, useSignOut } from "@/hooks";

const NAV_ITEMS = [
    { label: "Dashboard", to: APP_ROUTES.USER.DASHBOARD, exact: true },
    { label: "Watchlist", to: APP_ROUTES.USER.WATCHLIST, exact: false },
    { label: "Portfolio", to: APP_ROUTES.USER.PORTFOLIO, exact: false },
    { label: "Orders", to: APP_ROUTES.USER.ORDERS, exact: false },
    { label: "Funds", to: APP_ROUTES.USER.FUNDS, exact: true },
] as const;

export function AppLayout() {
    const user = useAppSelector((state) => state.auth.user);
    const toast = useAppSelector((state) => state.ui.toast);
    const theme = useAppSelector((state) => state.ui.theme);
    const dispatch = useAppDispatch();
    const location = useLocation();
    const [showSignOutModal, setShowSignOutModal] = useState(false);
    const mainScrollRef = useRef<HTMLElement>(null);

    useScrollToTopOnRouteChange(mainScrollRef);
    const { signOut: handleSignOut } = useSignOut();
    useInstrumentStatusSync(Boolean(user));

    useEffect(() => {
        if (location.state?.toast) {
            dispatch(showToast(location.state.toast));
            window.history.replaceState({}, document.title);
        }
    }, [location.state, dispatch]);

    const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
    const { data: watchlistItems = [] } = useWatchlistQuery();
    const watchlistStockIds = useMemo(
        () => new Set(watchlistItems.map((item) => item.stock.id)),
        [watchlistItems]
    );
    const addMutation = useAddToWatchlistMutation();
    const removeMutation = useRemoveFromWatchlistMutation();

    useEffect(() => {
        const handleSearchShortcut = (e: KeyboardEvent) => {
            if (
                e.key === "/" &&
                !isSearchModalOpen &&
                document.activeElement?.tagName !== "INPUT" &&
                document.activeElement?.tagName !== "TEXTAREA"
            ) {
                e.preventDefault();
                setIsSearchModalOpen(true);
            }
        };

        window.addEventListener("keydown", handleSearchShortcut);
        return () => window.removeEventListener("keydown", handleSearchShortcut);
    }, [isSearchModalOpen]);

    return (
        <div className="dashboard-root flex flex-col h-screen overflow-hidden bg-dash-bg text-dash-text font-sans" data-theme={theme}>
            <nav className="h-[48px] shrink-0 bg-dash-panel flex items-center justify-between px-5 border-b border-dash-border">
                <div className="flex items-center gap-5 shrink-0">
                    <Link to={APP_ROUTES.USER.DASHBOARD} className="text-xl font-bold text-primary-green tracking-tight shrink-0">
                        nexbid
                    </Link>

                    <NavbarNiftyTicker />
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    <button
                        type="button"
                        onClick={() => setIsSearchModalOpen(true)}
                        className="p-1 text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 rounded-md transition-colors cursor-pointer flex items-center justify-center mr-0.5"
                        title="Search instruments (/)"
                        aria-label="Search instruments"
                    >
                        <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <circle cx="11" cy="11" r="8" />
                            <path d="m21 21-4.3-4.3" />
                        </svg>
                    </button>

                    {NAV_ITEMS.map((item) => {
                        const isActive = item.exact
                            ? location.pathname === item.to
                            : location.pathname.startsWith(item.to);
                        return (
                            <Link
                                key={item.to}
                                to={item.to}
                                className={`${
                                    isActive
                                        ? "text-primary-green font-medium"
                                        : "text-dash-text-muted hover:text-dash-text"
                                } px-2.5 py-1 rounded-md text-sm transition-colors`}
                            >
                                {item.label}
                            </Link>
                        );
                    })}
                </div>

                <div className="flex items-center gap-5 text-sm shrink-0">
                    <NavbarMarginAvailable />

                    <Link
                        to={APP_ROUTES.USER.FUNDS}
                        className="text-dash-text-muted hover:text-dash-text text-xs font-medium border border-dash-border hover:border-dash-text-muted hover:bg-dash-panel-2 px-3 py-1 rounded-md transition-all duration-150 cursor-pointer"
                    >
                        Add Funds
                    </Link>

                    <NotificationBell />

                    <UserMenuDropdown
                        user={user}
                        onRequestSignOut={() => setShowSignOutModal(true)}
                    />
                </div>
                
            </nav>

            <main ref={mainScrollRef} className="flex-1 overflow-hidden h-[calc(100vh-48px)]">
                <Outlet />
            </main>

            {toast && (
                <Toast
                    title={toast.title}
                    message={toast.message}
                    type={toast.type}
                    duration={toast.duration}
                    onClose={() => dispatch(hideToast())}
                />
            )}

            <ConfirmModal
                isOpen={showSignOutModal}
                title="Confirm Sign Out"
                message="Are you sure you want to sign out of your account?"
                confirmText="Sign Out"
                cancelText="Cancel"
                confirmButtonVariant="danger"
                onConfirm={() => {
                    setShowSignOutModal(false);
                    handleSignOut();
                }}
                onCancel={() => setShowSignOutModal(false)}
            />

            <StockSearchModal
                isOpen={isSearchModalOpen}
                onClose={() => setIsSearchModalOpen(false)}
                watchlistStockIds={watchlistStockIds}
                watchlistCount={watchlistItems.length}
                maxLimit={100}
                onAddStock={async (stockId) => {
                    await addMutation.mutateAsync(stockId);
                }}
                onRemoveStock={async (stockId) => {
                    await removeMutation.mutateAsync(stockId);
                }}
                isAdding={addMutation.isPending}
                isRemoving={removeMutation.isPending}
            />
        </div>
    );
}
