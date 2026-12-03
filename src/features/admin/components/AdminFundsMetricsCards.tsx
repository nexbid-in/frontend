import { SkeletonCardGrid, SummaryStatCard, type SummaryStatCardProps } from "@/components/ui";
import { formatINR } from "@/utils";
import type { AdminFundsMetricsDTO } from "../types";

interface AdminFundsMetricsCardsProps {
    metrics?: AdminFundsMetricsDTO;
    isLoading?: boolean;
}

/**
 * Displays top-level platform revenue, virtual liquidity, and payment health KPIs.
 */
export function AdminFundsMetricsCards({ metrics, isLoading }: AdminFundsMetricsCardsProps) {
    if (isLoading && !metrics) {
        return (
            <SkeletonCardGrid
                variant="admin-kpi"
                cards={5}
                gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5"
            />
        );
    }

    const {
        totalRealRevenue = 0,
        todayRealRevenue = 0,
        totalVirtualIssued = 0,
        totalActiveWalletBalance = 0,
        totalLockedMargin = 0,
        successfulTopupsCount = 0,
        pendingTopupsCount = 0,
        pendingRealAmount = 0,
        failedTopupsCount = 0,
        successRatePercentage = 0,
    } = metrics || {};

    const cards: SummaryStatCardProps[] = [
        {
            label: "Total Revenue",
            badgeLabel: "All Time",
            badgeClassName: "bg-emerald-500/10 text-emerald-400",
            value: `₹${formatINR(totalRealRevenue)}`,
            subtitle: `${successfulTopupsCount.toLocaleString()} successful top-ups`,
        },
        {
            label: "Today's Revenue",
            badgeLabel: "Today",
            badgeClassName: "bg-green/10 text-green",
            value: `₹${formatINR(todayRealRevenue)}`,
            valueClassName: "text-green",
            subtitle: "Settled top-ups today",
        },
        {
            label: "Virtual Liquidity",
            badgeLabel: `₹${formatINR(totalActiveWalletBalance)} Active`,
            badgeClassName: "bg-indigo-500/15 text-indigo-400",
            value: `₹${formatINR(totalVirtualIssued)}`,
            subtitle: `₹${formatINR(totalLockedMargin)} locked margin`,
        },
        {
            label: "Pending Payments",
            badgeLabel: "Awaiting",
            badgeClassName: "bg-amber-500/10 text-amber-400",
            value: pendingTopupsCount.toLocaleString(),
            valueClassName: "text-amber-400",
            subtitle: `₹${formatINR(pendingRealAmount)} pending real amount`,
        },
        {
            label: "Payment Success Rate",
            badgeLabel: `${failedTopupsCount.toLocaleString()} Failed`,
            badgeClassName: failedTopupsCount > 0 ? "bg-red/10 text-red" : "bg-green/10 text-green",
            value: `${successRatePercentage.toFixed(1)}%`,
            subtitle: "Across completed & failed attempts",
        },
    ];

    return (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {cards.map((card) => (
                <SummaryStatCard key={card.label} variant="admin-kpi" {...card} />
            ))}
        </section>
    );
}
