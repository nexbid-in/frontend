import type { FC } from "react";
import type { DashboardHoldingsOverview } from "../types";
import { APP_ROUTES } from "@/constants/routes";
import { formatCurrencyINR, formatCompactINRMetric } from "@/utils";
import { DashboardOverviewSection } from "./DashboardOverviewSection";

interface HoldingsOverviewCardProps {
    holdings?: DashboardHoldingsOverview;
    isLoading?: boolean;
}

export const HoldingsOverviewCard: FC<HoldingsOverviewCardProps> = ({
    holdings,
    isLoading = false,
}) => {
    const count = holdings?.totalHoldingsCount ?? 0;
    const invested = holdings?.totalInvestmentValue ?? 0;
    const current = holdings?.totalCurrentValue ?? 0;
    const totalPnl = holdings?.totalPnl ?? 0;
    const totalPnlPct = holdings?.totalPnlPercentage ?? 0;
    const dayPnl = holdings?.dayPnl ?? 0;
    const dayPnlPct = holdings?.dayPnlPercentage ?? 0;

    const isTotalPositive = totalPnl >= 0;
    const isDayPositive = dayPnl >= 0;

    return (
        <DashboardOverviewSection
            title="Holdings"
            count={count}
            viewAllTo={`${APP_ROUTES.USER.PORTFOLIO}?tab=holdings`}
            viewAllLabel="View Holdings"
            isLoading={isLoading && !holdings}
            skeletonCount={4}
        >
            <div className="flex flex-col">
                <span className="text-xs text-dash-text-muted mb-1 select-none">
                    Current value
                </span>
                <span
                    className="text-xl sm:text-2xl font-bold font-mono text-dash-text tracking-tight cursor-help"
                    title={`Exact: ${formatCurrencyINR(current, false, true)}`}
                >
                    ₹{formatCompactINRMetric(current, false)}
                </span>
            </div>

            <div className="flex flex-col">
                <span className="text-xs text-dash-text-muted mb-1 select-none">
                    Total investment
                </span>
                <span
                    className="text-xl sm:text-2xl font-bold font-mono text-dash-text tracking-tight cursor-help"
                    title={`Exact: ${formatCurrencyINR(invested, false, true)}`}
                >
                    ₹{formatCompactINRMetric(invested, false)}
                </span>
            </div>

            <div className="flex flex-col">
                <span className="text-xs text-dash-text-muted mb-1 select-none">
                    Total P&L
                </span>
                <div className="flex items-baseline gap-2">
                    <span
                        className={`text-xl sm:text-2xl font-bold font-mono tracking-tight cursor-help ${
                            isTotalPositive ? "text-[#22c55e]" : "text-[#ef4444]"
                        }`}
                        title={`Exact: ${formatCurrencyINR(totalPnl, true, true)}`}
                    >
                        {formatCurrencyINR(totalPnl, true, true)}
                    </span>
                    <span
                        className={`text-xs font-mono font-medium ${
                            isTotalPositive ? "text-emerald-400" : "text-rose-400"
                        }`}
                    >
                        {isTotalPositive ? `+${totalPnlPct.toFixed(2)}%` : `${totalPnlPct.toFixed(2)}%`}
                    </span>
                </div>
            </div>

            <div className="flex flex-col">
                <span className="text-xs text-dash-text-muted mb-1 select-none">
                    Today's P&L
                </span>
                <div className="flex items-baseline gap-2">
                    <span
                        className={`text-xl sm:text-2xl font-bold font-mono tracking-tight cursor-help ${
                            isDayPositive ? "text-[#22c55e]" : "text-[#ef4444]"
                        }`}
                        title={`Exact: ${formatCurrencyINR(dayPnl, true, true)}`}
                    >
                        {formatCurrencyINR(dayPnl, true, true)}
                    </span>
                    <span
                        className={`text-xs font-mono font-medium ${
                            isDayPositive ? "text-emerald-400" : "text-rose-400"
                        }`}
                    >
                        {isDayPositive ? `+${dayPnlPct.toFixed(2)}%` : `${dayPnlPct.toFixed(2)}%`}
                    </span>
                </div>
            </div>
        </DashboardOverviewSection>
    );
};
