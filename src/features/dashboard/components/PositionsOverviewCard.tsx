import type { FC } from "react";
import type { DashboardPositionsOverview } from "../types";
import { APP_ROUTES } from "@/constants/routes";
import { formatCurrencyINR } from "@/utils";
import { DashboardOverviewSection } from "./DashboardOverviewSection";

interface PositionsOverviewCardProps {
    positions?: DashboardPositionsOverview;
    isLoading?: boolean;
}

export const PositionsOverviewCard: FC<PositionsOverviewCardProps> = ({
    positions,
    isLoading = false,
}) => {
    const openCount = positions?.openPositionsCount ?? 0;
    const realized = positions?.dayRealizedPnL ?? 0;
    const unrealized = positions?.dayUnrealizedPnL ?? 0;
    const sessionCount = positions?.sessionPositionsCount ?? 0;

    const isRealizedPositive = realized >= 0;
    const isUnrealizedPositive = unrealized >= 0;

    return (
        <DashboardOverviewSection
            title="Positions"
            count={openCount}
            viewAllTo={APP_ROUTES.USER.PORTFOLIO}
            viewAllLabel="View Positions"
            isLoading={isLoading && !positions}
            skeletonCount={3}
        >
            <div className="flex flex-col">
                <span className="text-xs text-dash-text-muted mb-1 select-none">
                    Realized P&L
                </span>
                <span
                    className={`text-xl sm:text-2xl font-bold font-mono tracking-tight cursor-help ${
                        isRealizedPositive ? "text-[#22c55e]" : "text-[#ef4444]"
                    }`}
                    title={`Exact: ${formatCurrencyINR(realized, true, true)}`}
                >
                    {formatCurrencyINR(realized, true, true)}
                </span>
            </div>

            <div className="flex flex-col">
                <span className="text-xs text-dash-text-muted mb-1 select-none">
                    Unrealized P&L
                </span>
                <span
                    className={`text-xl sm:text-2xl font-bold font-mono tracking-tight cursor-help ${
                        isUnrealizedPositive ? "text-[#22c55e]" : "text-[#ef4444]"
                    }`}
                    title={`Exact: ${formatCurrencyINR(unrealized, true, true)}`}
                >
                    {formatCurrencyINR(unrealized, true, true)}
                </span>
            </div>

            <div className="flex flex-col">
                <span className="text-xs text-dash-text-muted mb-1 select-none">
                    Session positions
                </span>
                <span className="text-xl sm:text-2xl font-bold font-mono text-dash-text tracking-tight">
                    {sessionCount}
                </span>
            </div>
        </DashboardOverviewSection>
    );
};
