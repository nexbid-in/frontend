import type { FC } from "react";
import type { DashboardMargins } from "../types";
import { formatCurrencyINR, formatCompactINRMetric } from "@/utils";
import { DashboardOverviewSection } from "./DashboardOverviewSection";

interface MarginSummaryCardProps {
    margins?: DashboardMargins;
    isLoading?: boolean;
}

export const MarginSummaryCard: FC<MarginSummaryCardProps> = ({
    margins,
    isLoading = false,
}) => {
    const availableMargin = margins?.availableMargin ?? 0;
    const usedMargin = margins?.usedMargin ?? 0;
    const availableCash = margins?.availableCash ?? 0;

    return (
        <DashboardOverviewSection
            title="Equity"
            isLoading={isLoading && !margins}
            skeletonCount={3}
        >
            <div className="flex flex-col">
                <span className="text-xs text-dash-text-muted mb-1 select-none">
                    Available margin
                </span>
                <span
                    className="text-xl sm:text-2xl font-bold font-mono text-emerald-400 tracking-tight cursor-help"
                    title={`Exact: ${formatCurrencyINR(availableMargin, false, true)}`}
                >
                    ₹{formatCompactINRMetric(availableMargin, false)}
                </span>
            </div>

            <div className="flex flex-col">
                <span className="text-xs text-dash-text-muted mb-1 select-none">
                    Used margin
                </span>
                <span
                    className="text-xl sm:text-2xl font-bold font-mono text-dash-text tracking-tight cursor-help"
                    title={`Exact: ${formatCurrencyINR(usedMargin, false, true)}`}
                >
                    ₹{formatCompactINRMetric(usedMargin, false)}
                </span>
            </div>

            <div className="flex flex-col">
                <span className="text-xs text-dash-text-muted mb-1 select-none">
                    Available cash
                </span>
                <span
                    className="text-xl sm:text-2xl font-bold font-mono text-dash-text tracking-tight cursor-help"
                    title={`Exact: ${formatCurrencyINR(availableCash, false, true)}`}
                >
                    ₹{formatCompactINRMetric(availableCash, false)}
                </span>
            </div>
        </DashboardOverviewSection>
    );
};
