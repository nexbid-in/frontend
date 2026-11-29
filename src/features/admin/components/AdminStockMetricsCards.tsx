import { SkeletonCardGrid, SummaryStatCard, type SummaryStatCardProps } from "@/components/ui";
import type { AdminStockMetrics, AdminStockItem } from "@/types/adminStock";

interface AdminStockMetricsCardsProps {
    metrics?: AdminStockMetrics;
    stocks?: AdminStockItem[];
    isLoading?: boolean;
}

export function AdminStockMetricsCards({
    metrics,
    stocks = [],
    isLoading = false,
}: AdminStockMetricsCardsProps) {
    if (isLoading && !metrics) {
        return (
            <SkeletonCardGrid
                variant="admin-kpi"
                cards={4}
                gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
            />
        );
    }

    const { totalStocks = 0, activeStocks = 0, tradableStocks = 0 } = metrics || {};
    const sampleEquities = stocks.filter((s) => s.type === "EQUITY").length;
    const sampleIndices = stocks.filter((s) => s.type === "INDEX").length;
    const activePercent = totalStocks > 0 ? Math.round((activeStocks / totalStocks) * 100) : 0;
    const tradablePercent = totalStocks > 0 ? Math.round((tradableStocks / totalStocks) * 100) : 0;

    const cards: SummaryStatCardProps[] = [
        {
            label: "Total Instruments",
            badgeLabel: "Directory",
            value: totalStocks.toLocaleString(),
            subtitle: "Total instruments registered in directory",
        },
        {
            label: "Active Instruments",
            badgeLabel: `${activePercent}% live`,
            badgeClassName: "bg-green/10 text-green",
            value: activeStocks.toLocaleString(),
            valueClassName: "text-green",
            subtitle: "Visible to traders in search & watchlists",
        },
        {
            label: "Tradable Instruments",
            badgeLabel: `${tradablePercent}% eligible`,
            badgeClassName: "bg-blue-500/10 text-blue-400",
            value: tradableStocks.toLocaleString(),
            valueClassName: "text-blue-400",
            subtitle: "Eligible for order placement & execution",
        },
        {
            label: "Indices vs Equities",
            badgeLabel: "Breakdown",
            badgeClassName: "bg-purple-500/15 text-purple-400",
            subtitle: "Indices are strictly view-only (non-tradable)",
            value: (
                <span className="flex items-baseline gap-1.5">
                    <span className="text-cyan-400">{sampleEquities}</span>
                    <span className="text-xs font-medium text-text-secondary">Equity</span>
                    <span className="text-text-secondary/40 text-xs">/</span>
                    <span className="text-purple-400">{sampleIndices}</span>
                    <span className="text-xs font-medium text-text-secondary">Index</span>
                </span>
            ),
        },
    ];

    return (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {cards.map((card) => (
                <SummaryStatCard key={card.label} variant="admin-kpi" {...card} />
            ))}
        </section>
    );
}
