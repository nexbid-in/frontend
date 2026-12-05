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
        totalBonusGiven = 0,
        bonusTransactionsCount = 0,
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
            value: `₹${formatINR(totalVirtualIssued + totalBonusGiven)}`,
            subtitle: `₹${formatINR(totalLockedMargin)} locked margin`,
        },
        {
            label: "Bonus Given",
            badgeLabel: "Promo",
            badgeClassName: "bg-purple-500/15 text-purple-400",
            value: `₹${formatINR(totalBonusGiven)}`,
            valueClassName: "text-purple-400",
            subtitle: `${bonusTransactionsCount.toLocaleString()} bonus credits`,
        },
        {
            label: "Payments",
            badgeLabel: `${successRatePercentage.toFixed(1)}% Rate`,
            badgeClassName:
                pendingTopupsCount > 0 || failedTopupsCount > 0
                    ? "bg-amber-500/10 text-amber-400"
                    : "bg-green/10 text-green",
            subtitle: `₹${formatINR(pendingRealAmount)} pending real amount`,
            value: (
                <span className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-green">{successfulTopupsCount}</span>
                    <span className="text-[11px] font-medium text-text-secondary">Ok</span>
                    <span className="text-text-secondary/40 text-xs">/</span>
                    <span className="text-amber-400">{pendingTopupsCount}</span>
                    <span className="text-[11px] font-medium text-text-secondary">Pend</span>
                    <span className="text-text-secondary/40 text-xs">/</span>
                    <span className="text-red">{failedTopupsCount}</span>
                    <span className="text-[11px] font-medium text-text-secondary">Fail</span>
                </span>
            ),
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
