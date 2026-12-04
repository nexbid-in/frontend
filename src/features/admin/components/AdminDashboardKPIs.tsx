import { SkeletonCardGrid, SummaryStatCard, type SummaryStatCardProps } from "@/components/ui";
import { formatINR } from "@/utils";
import type { AdminDashboardKPIsDTO } from "../types";

interface AdminDashboardKPIsProps {
    kpis?: AdminDashboardKPIsDTO;
    isLoading?: boolean;
}

export function AdminDashboardKPIs({ kpis, isLoading }: AdminDashboardKPIsProps) {
    if (isLoading && !kpis) {
        return (
            <SkeletonCardGrid
                variant="admin-kpi"
                cards={4}
                gridClassName="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            />
        );
    }

    const {
        totalUsers = 0,
        newUsersThisWeek = 0,
        dauCount = 0,
        dauPercentage = 0,
        blockedUsersCount = 0,
        totalRealRevenue = 0,
        todayRealRevenue = 0,
        successfulTopupsCount = 0,
        paymentSuccessRate = 0,
        totalTradesCount = 0,
        todayTradesCount = 0,
        totalTurnover = 0,
        orderFillRate = 0,
        totalLockedMargin = 0,
        openPositionsCount = 0,
        misOpenPositionsCount = 0,
        cncOpenPositionsCount = 0,
    } = kpis || {};

    const cards: SummaryStatCardProps[] = [
        {
            label: "Total Users & DAU",
            badgeLabel: `${dauPercentage}% DAU`,
            badgeClassName: "bg-indigo-500/15 text-indigo-400",
            value: totalUsers.toLocaleString("en-IN"),
            subtitle: `${dauCount.toLocaleString("en-IN")} active today · +${newUsersThisWeek} this week${blockedUsersCount > 0 ? ` · ${blockedUsersCount} blocked` : ""}`,
        },
        {
            label: "Real Platform Revenue",
            badgeLabel: `${paymentSuccessRate}% Conv.`,
            badgeClassName: "bg-green/10 text-green",
            value: `₹${formatINR(totalRealRevenue)}`,
            valueClassName: "text-green",
            subtitle: `₹${formatINR(todayRealRevenue)} today · ${successfulTopupsCount.toLocaleString("en-IN")} top-ups`,
        },
        {
            label: "Executed Trades & Volume",
            badgeLabel: `${orderFillRate}% Fill Rate`,
            badgeClassName: "bg-emerald-500/10 text-emerald-400",
            value: totalTradesCount.toLocaleString("en-IN"),
            subtitle: `${todayTradesCount.toLocaleString("en-IN")} today · ₹${formatINR(totalTurnover)} turnover`,
        },
        {
            label: "Active Risk & Locked Margin",
            badgeLabel: `${openPositionsCount} Open`,
            badgeClassName:
                totalLockedMargin > 0
                    ? "bg-amber-500/15 text-amber-400"
                    : "bg-muted text-text-secondary",
            value: `₹${formatINR(totalLockedMargin)}`,
            subtitle: `${misOpenPositionsCount} MIS intraday · ${cncOpenPositionsCount} CNC delivery`,
        },
    ];

    return (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
                <SummaryStatCard key={card.label} variant="admin-kpi" {...card} />
            ))}
        </section>
    );
}
