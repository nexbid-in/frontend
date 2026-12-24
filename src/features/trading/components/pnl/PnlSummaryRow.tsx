import type { FC } from "react";
import { SkeletonCardGrid, SummaryStatCard, type SummaryStatCardProps } from "@/components/ui";
import type { PnlSummary } from "../../types";
import { formatCurrencyINR, formatCompactINRMetric } from "../../utils/pnlFormatters";
import { ChargesBreakdownButton } from "../ChargesBreakdownButton";

interface PnlSummaryRowProps {
    summary?: PnlSummary;
    isLoading?: boolean;
    onOpenChargesBreakdown: () => void;
}

export const PnlSummaryRow: FC<PnlSummaryRowProps> = ({
    summary,
    isLoading = false,
    onOpenChargesBreakdown,
}) => {
    if (isLoading) {
        return (
            <SkeletonCardGrid
                variant="dash-inline"
                cards={4}
                gridClassName="flex items-center justify-between w-full"
            />
        );
    }

    const grossRealized = summary?.realizedPnL ?? 0;
    const charges = summary?.charges ?? 0;
    const netRealized = summary?.netRealizedPnL ?? 0;
    const unrealized = summary?.unrealizedPnL ?? 0;

    const items: SummaryStatCardProps[] = [
        {
            label: "Realised P&L",
            value: formatCompactINRMetric(grossRealized, true),
            valueClassName: grossRealized >= 0 ? "text-[#22c55e]" : "text-[#ef4444]",
            title: `Exact: ${formatCurrencyINR(grossRealized, true)}`,
        },
        {
            label: "Charges & taxes",
            value: formatCompactINRMetric(charges, false),
            title: `Exact: ${formatCurrencyINR(charges, false)}`,
            action: <ChargesBreakdownButton onClick={onOpenChargesBreakdown} />,
        },
        {
            label: "Net realised P&L",
            value: formatCompactINRMetric(netRealized, true),
            valueClassName: netRealized >= 0 ? "text-[#22c55e]" : "text-[#ef4444]",
            title: `Exact: ${formatCurrencyINR(netRealized, true)}`,
        },
        {
            label: "Unrealised P&L",
            value: formatCompactINRMetric(unrealized, true),
            valueClassName: unrealized >= 0 ? "text-[#22c55e]" : "text-[#ef4444]",
            title: `Exact: ${formatCurrencyINR(unrealized, true)}`,
        },
    ];

    return (
        <div className="p-5 sm:py-6 px-6 sm:px-10 md:px-16 lg:px-24 xl:px-32 bg-dash-panel border border-dash-border rounded-lg">
            <div className="flex flex-col sm:grid sm:grid-cols-2 lg:flex lg:flex-row lg:items-center lg:justify-between w-full gap-6 sm:gap-8 lg:gap-0">
                {items.map((item) => (
                    <SummaryStatCard key={item.label} variant="dash-inline" {...item} />
                ))}
            </div>
        </div>
    );
};
