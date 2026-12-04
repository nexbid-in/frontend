import { useState } from "react";
import { RefreshButton } from "@/components/ui";
import { useAdminDashboardQuery } from "../hooks/useAdminDashboard";
import { AdminDashboardKPIs } from "../components/AdminDashboardKPIs";
import { AdminDashboardTrends } from "../components/AdminDashboardTrends";
import { AdminDashboardAlertsAndExposure } from "../components/AdminDashboardAlertsAndExposure";
import { AdminDashboardLiveFeeds } from "../components/AdminDashboardLiveFeeds";
import type { AdminDashboardRange } from "../types";

export function AdminDashboardPage() {
    const [range, setRange] = useState<AdminDashboardRange>("30d");
    const { data, isLoading, isFetching, isError, refetch } =
        useAdminDashboardQuery(range);

    return (
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h1 className="text-lg font-semibold text-text-primary">
                        Executive Control Center
                    </h1>
                    <p className="text-xs text-text-secondary mt-0.5">
                        Platform-wide engagement, real revenue, risk exposure, and live operational feeds
                    </p>
                </div>
                <div className="flex items-center gap-2.5">
                    <RefreshButton
                        onClick={() => refetch()}
                        isRefreshing={isFetching}
                    />
                </div>
            </header>

            {isError && !data ? (
                <section className="rounded-xl border border-red/30 bg-red/5 p-6 text-center space-y-2">
                    <p className="text-sm font-medium text-red">
                        Failed to load Executive Control Center metrics.
                    </p>
                    <button
                        type="button"
                        onClick={() => refetch()}
                        className="text-xs font-medium text-text-primary underline hover:text-primary-green"
                    >
                        Try again
                    </button>
                </section>
            ) : (
                <>
                    <AdminDashboardKPIs kpis={data?.kpis} isLoading={isLoading} />

                    <AdminDashboardTrends
                        trends={data?.trends ?? []}
                        range={range}
                        onRangeChange={setRange}
                        isLoading={isLoading}
                    />

                    <AdminDashboardAlertsAndExposure
                        alerts={data?.alerts}
                        topSymbols={data?.topConcentratedSymbols ?? []}
                    />

                    <AdminDashboardLiveFeeds
                        recentOrders={data?.recentOrders ?? []}
                        recentTopups={data?.recentTopups ?? []}
                    />
                </>
            )}
        </main>
    );
}
