import type { FC } from "react";
import { SkeletonCardGrid, SummaryStatCard, type SummaryStatCardProps } from "@/components/ui";
import type { TradebookSummary } from "../../types";
import { formatCurrencyINR, formatCompactINRMetric } from "../../utils/pnlFormatters";
import { ChargesBreakdownButton } from "../ChargesBreakdownButton";

interface TradebookSummaryRowProps {
    summary?: TradebookSummary;
    isLoading?: boolean;
    isFetching?: boolean;
    onOpenChargesBreakdown: () => void;
}

export const TradebookSummaryRow: FC<TradebookSummaryRowProps> = ({
    summary,
    isLoading = false,
    isFetching = false,
    onOpenChargesBreakdown,
}) => {
    if (isLoading && !summary) {
        return (
            <SkeletonCardGrid
                variant="dash-inline"
                cards={4}
                gridClassName="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 items-start justify-between"
            />
        );
    }

    const totalTrades = summary?.totalTrades ?? 0;
    const buyTurnover = summary?.totalBuyTurnover ?? 0;
    const sellTurnover = summary?.totalSellTurnover ?? 0;
    const totalCharges = summary?.totalCharges ?? 0;

    const items: SummaryStatCardProps[] = [
        { label: "Total executions", value: totalTrades },
        {
            label: "Buy turnover",
            value: formatCompactINRMetric(buyTurnover, false),
            title: `Exact: ${formatCurrencyINR(buyTurnover, false, true)}`,
        },
        {
            label: "Sell turnover",
            value: formatCompactINRMetric(sellTurnover, false),
            title: `Exact: ${formatCurrencyINR(sellTurnover, false, true)}`,
        },
        {
            label: "Charges & taxes",
            value: formatCompactINRMetric(totalCharges, false),
            title: `Exact: ${formatCurrencyINR(totalCharges, false, true)}`,
            action: <ChargesBreakdownButton onClick={onOpenChargesBreakdown} />,
        },
    ];

    return (
        <div
            className={`p-5 sm:py-6 px-6 sm:px-10 md:px-16 lg:px-24 xl:px-32 bg-dash-panel border border-dash-border rounded-lg transition-opacity duration-300 ${
                isFetching ? "opacity-75" : "opacity-100"
            }`}
        >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 items-start justify-between">
                {items.map((item) => (
                    <SummaryStatCard key={item.label} variant="dash-inline" {...item} />
                ))}
            </div>
        </div>
    );
};
