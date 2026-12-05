import { Link } from "react-router-dom";
import { APP_ROUTES } from "@/constants/routes";
import { formatINR } from "@/utils";
import type {
    AdminDashboardAlertsDTO,
    AdminDashboardConcentratedSymbolDTO,
} from "../types";

interface AdminDashboardAlertsAndExposureProps {
    alerts?: AdminDashboardAlertsDTO;
    topSymbols: AdminDashboardConcentratedSymbolDTO[];
}

export function AdminDashboardAlertsAndExposure({
    alerts,
    topSymbols,
}: AdminDashboardAlertsAndExposureProps) {
    const {
        pendingPaymentsCount = 0,
        pendingPaymentsAmount = 0,
        restrictedWalletsCount = 0,
        frozenWalletsCount = 0,
        suspendedWalletsCount = 0,
        pendingAmoOrdersCount = 0,
        haltedStocksCount = 0,
    } = alerts || {};

    const alertItems = [
        {
            title: "Pending Payments",
            count: pendingPaymentsCount,
            detail:
                pendingPaymentsCount > 0
                    ? `₹${formatINR(pendingPaymentsAmount)} awaiting reconciliation`
                    : "All top-up payments settled",
            to: APP_ROUTES.ADMIN.FUNDS,
            cta: "Reconcile",
            tone:
                pendingPaymentsCount > 0
                    ? "border-amber-500/30 bg-amber-500/5 text-amber-400"
                    : "border-border-muted bg-panel-2/40 text-text-secondary",
        },
        {
            title: "Restricted Wallets",
            count: restrictedWalletsCount,
            detail:
                restrictedWalletsCount > 0
                    ? `${frozenWalletsCount} frozen · ${suspendedWalletsCount} suspended`
                    : "All trader wallets active",
            to: `${APP_ROUTES.ADMIN.FUNDS}?tab=wallets`,
            cta: "Review",
            tone:
                restrictedWalletsCount > 0
                    ? "border-red/30 bg-red/5 text-red"
                    : "border-border-muted bg-panel-2/40 text-text-secondary",
        },
        {
            title: "Pending AMO Queue",
            count: pendingAmoOrdersCount,
            detail:
                pendingAmoOrdersCount > 0
                    ? "After-market orders queued for open"
                    : "No queued after-market orders",
            to: APP_ROUTES.ADMIN.ORDERS,
            cta: "Inspect",
            tone:
                pendingAmoOrdersCount > 0
                    ? "border-indigo-500/30 bg-indigo-500/5 text-indigo-400"
                    : "border-border-muted bg-panel-2/40 text-text-secondary",
        },
        {
            title: "Halted / Inactive Stocks",
            count: haltedStocksCount,
            detail:
                haltedStocksCount > 0
                    ? "Disabled or non-tradable instruments"
                    : "All catalog stocks tradable",
            to: APP_ROUTES.ADMIN.STOCKS,
            cta: "Manage",
            tone:
                haltedStocksCount > 0
                    ? "border-amber-500/30 bg-amber-500/5 text-amber-400"
                    : "border-border-muted bg-panel-2/40 text-text-secondary",
        },
    ];

    return (
        <section className="grid gap-6 lg:grid-cols-5">
            {/* Operational Alerts ("Needs Attention") */}
            <article className="lg:col-span-2 rounded-xl border border-border-muted bg-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-sm font-semibold text-text-primary">
                            Operational Alerts
                        </h2>
                        <p className="text-xs text-text-secondary mt-0.5">
                            Items requiring administrative oversight
                        </p>
                    </div>
                </div>

                <div className="space-y-2.5">
                    {alertItems.map((item) => (
                        <Link
                            key={item.title}
                            to={item.to}
                            className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition-colors hover:bg-panel-2 ${item.tone}`}
                        >
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-text-primary">
                                        {item.title}
                                    </span>
                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-bold bg-panel-2 text-text-primary border border-border-muted">
                                        {item.count}
                                    </span>
                                </div>
                                <p className="text-[11px] text-text-secondary truncate mt-0.5">
                                    {item.detail}
                                </p>
                            </div>
                            <span className="text-[11px] font-medium shrink-0 hover:underline">
                                {item.cta} →
                            </span>
                        </Link>
                    ))}
                </div>
            </article>

            {/* Top Concentrated Symbols */}
            <article className="lg:col-span-3 rounded-xl border border-border-muted bg-card overflow-hidden flex flex-col">
                <div className="p-5 border-b border-border-muted flex items-center justify-between">
                    <div>
                        <h2 className="text-sm font-semibold text-text-primary">
                            Top Traded Symbols
                        </h2>
                        <p className="text-xs text-text-secondary mt-0.5">
                            Highest active margin exposure across open trader positions
                        </p>
                    </div>
                    <Link
                        to={APP_ROUTES.ADMIN.STOCKS}
                        className="text-xs font-medium text-primary-green hover:underline"
                    >
                        Manage stocks →
                    </Link>
                </div>

                {topSymbols.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center p-8 text-xs text-text-secondary">
                        No open positions across any symbols right now.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-border-muted text-[11px] font-medium text-text-secondary uppercase tracking-wider bg-panel-2/30">
                                    <th className="py-3 px-4">Symbol</th>
                                    <th className="py-3 px-4 text-right">Positions (MIS)</th>
                                    <th className="py-3 px-4 text-right">Holdings (CNC)</th>
                                    <th className="py-3 px-4 text-right">Net Qty</th>
                                    <th className="py-3 px-4 text-right">Locked Margin</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-muted/60 text-xs">
                                {topSymbols.map((item) => (
                                    <tr
                                        key={item.symbol}
                                        className="hover:bg-panel-2/40 transition-colors"
                                    >
                                        <td className="py-3 px-4">
                                            <div className="font-semibold text-text-primary">
                                                {item.symbol}
                                            </div>
                                            <div className="text-[11px] text-text-secondary truncate max-w-[200px]">
                                                {item.companyName}
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 text-right text-text-secondary">
                                            {item.misPositionsCount}
                                        </td>
                                        <td className="py-3 px-4 text-right text-text-secondary">
                                            {item.cncHoldingsCount}
                                        </td>
                                        <td className="py-3 px-4 text-right font-medium text-text-primary">
                                            {item.totalQuantity.toLocaleString("en-IN")}
                                        </td>
                                        <td className="py-3 px-4 text-right font-semibold text-amber-400">
                                            ₹{formatINR(item.blockedMargin)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </article>
        </section>
    );
}
