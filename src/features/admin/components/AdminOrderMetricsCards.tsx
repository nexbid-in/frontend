import { SkeletonCardGrid, SummaryStatCard, type SummaryStatCardProps } from "@/components/ui";
import { formatINR } from "@/utils";
import type { AdminOrderMetricsDTO } from "../types";

interface AdminOrderMetricsCardsProps {
    metrics?: AdminOrderMetricsDTO;
    isLoading?: boolean;
}

export function AdminOrderMetricsCards({ metrics, isLoading }: AdminOrderMetricsCardsProps) {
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
        todayOrdersCount = 0,
        todayTurnover = 0,
        pendingAmoCount = 0,
        todayExecutedCount = 0,
        todayRejectedCount = 0,
        todayCancelledCount = 0,
    } = metrics || {};

    const cards: SummaryStatCardProps[] = [
        {
            label: "Today's Orders",
            badgeLabel: "Today",
            value: todayOrdersCount.toLocaleString(),
            subtitle: "Total orders placed today",
        },
        {
            label: "Today's Turnover",
            badgeLabel: "Volume",
            badgeClassName: "bg-emerald-500/10 text-emerald-400",
            value: `₹${formatINR(todayTurnover)}`,
            subtitle: "Aggregate filled volume",
        },
        {
            label: "Executed",
            badgeLabel: "Filled",
            badgeClassName: "bg-green/10 text-green",
            value: todayExecutedCount.toLocaleString(),
            valueClassName: "text-green",
            subtitle: "Successful executions",
        },
        {
            label: "Pending AMO",
            badgeLabel: "Queued",
            badgeClassName: "bg-purple-500/15 text-purple-400",
            value: pendingAmoCount.toLocaleString(),
            valueClassName: "text-purple-400",
            subtitle: "Orders for next session",
        },
        {
            label: "Inactive / Failed",
            badgeLabel: `${todayCancelledCount + todayRejectedCount} Total`,
            badgeClassName: "bg-red/10 text-red",
            subtitle: "Cancelled or rejected orders",
            value: (
                <span className="flex items-baseline gap-1.5">
                    <span className="text-text-primary">{todayCancelledCount}</span>
                    <span className="text-xs font-medium text-text-secondary">Canc</span>
                    <span className="text-text-secondary/40 text-xs">/</span>
                    <span className="text-red">{todayRejectedCount}</span>
                    <span className="text-xs font-medium text-text-secondary">Rej</span>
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
