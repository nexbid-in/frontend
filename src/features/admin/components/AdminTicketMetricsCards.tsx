import type { FC } from "react";
import {
    SkeletonCardGrid,
    SummaryStatCard,
    type SummaryStatCardProps,
} from "@/components/ui";
import type { AdminTicketMetricsDTO } from "@/features/tickets";

interface AdminTicketMetricsCardsProps {
    metrics?: AdminTicketMetricsDTO;
    isLoading?: boolean;
}

export const AdminTicketMetricsCards: FC<AdminTicketMetricsCardsProps> = ({
    metrics,
    isLoading,
}) => {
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
        awaitingAdminReplyCount = 0,
        openCount = 0,
        inProgressCount = 0,
        waitingOnUserCount = 0,
        resolvedCount = 0,
    } = metrics || {};

    const cards: SummaryStatCardProps[] = [
        {
            label: "Awaiting Reply",
            badgeLabel: "Action Needed",
            badgeClassName: "bg-amber-500/15 text-amber-400 border border-amber-500/20",
            value: awaitingAdminReplyCount.toLocaleString(),
            valueClassName:
                awaitingAdminReplyCount > 0 ? "text-amber-400" : "text-text-primary",
            subtitle: "Tickets waiting on support",
        },
        {
            label: "Open",
            badgeLabel: "New",
            badgeClassName: "bg-blue-500/10 text-blue-400 border border-blue-500/20",
            value: openCount.toLocaleString(),
            valueClassName: "text-blue-400",
            subtitle: "Unassigned / fresh tickets",
        },
        {
            label: "In Progress",
            badgeLabel: "Active",
            badgeClassName: "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20",
            value: inProgressCount.toLocaleString(),
            valueClassName: "text-indigo-400",
            subtitle: "Currently being investigated",
        },
        {
            label: "Waiting on User",
            badgeLabel: "Pending User",
            badgeClassName: "bg-panel-2 text-text-secondary border border-border-muted",
            value: waitingOnUserCount.toLocaleString(),
            subtitle: "Awaiting customer response",
        },
        {
            label: "Resolved",
            badgeLabel: "Solved",
            badgeClassName: "bg-green/10 text-green border border-green/20",
            value: resolvedCount.toLocaleString(),
            valueClassName: "text-green",
            subtitle: "Pending user confirmation",
        },
    ];

    return (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {cards.map((card) => (
                <SummaryStatCard key={card.label} variant="admin-kpi" {...card} />
            ))}
        </section>
    );
};
