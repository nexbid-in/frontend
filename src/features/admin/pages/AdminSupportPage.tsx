import { useState } from "react";
import { RefreshButton, SearchInput, UserAvatar } from "@/components/ui";
import { useDebouncedValue } from "@/hooks";
import {
    TICKET_CATEGORIES,
    TICKET_PRIORITIES,
    TICKET_STATUSES,
    TicketCategoryChip,
    TicketPriorityBadge,
    TicketReopenBadge,
    TicketStatusBadge,
    useAdminTicketMetricsQuery,
    useAdminTicketsQueueQuery,
    type TicketCategory,
    type TicketPriority,
    type TicketStatus,
} from "@/features/tickets";
import { formatRelativeTime, formatSplitDateTime } from "@/utils";
import { AdminDataTableCard } from "../components/AdminDataTableCard";
import { AdminTicketMetricsCards } from "../components/AdminTicketMetricsCards";
import { AdminTicketWorkspaceDrawer } from "../components/AdminTicketWorkspaceDrawer";

type StatusFilter = "ALL" | TicketStatus;
type CategoryFilter = "ALL" | TicketCategory;
type PriorityFilter = "ALL" | TicketPriority;

const PAGE_LIMIT = 15;

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
    { value: "ALL", label: "All" },
    ...TICKET_STATUSES.map((s) => ({ value: s.value, label: s.adminLabel })),
];

export function AdminSupportPage() {
    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
    const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALL");
    const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("ALL");
    const [needsReplyOnly, setNeedsReplyOnly] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebouncedValue(searchQuery, 300, {
        flushEmptyString: true,
    });

    const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

    const {
        data: metrics,
        isLoading: isMetricsLoading,
        refetch: refetchMetrics,
    } = useAdminTicketMetricsQuery();

    const {
        data: queueData,
        isLoading: isQueueLoading,
        isFetching: isQueueFetching,
        error: queueError,
        refetch: refetchQueue,
    } = useAdminTicketsQueueQuery({
        page,
        limit: PAGE_LIMIT,
        status: statusFilter,
        category: categoryFilter,
        priority: priorityFilter,
        awaitingAdminReply: needsReplyOnly ? true : undefined,
        search: debouncedSearch || undefined,
    });

    const tickets = queueData?.tickets ?? [];
    const pagination = queueData?.pagination;
    const totalTickets = pagination?.total ?? 0;
    const totalPages = Math.max(1, pagination?.totalPages ?? 1);

    const hasActiveFilters =
        statusFilter !== "ALL" ||
        categoryFilter !== "ALL" ||
        priorityFilter !== "ALL" ||
        needsReplyOnly ||
        Boolean(searchQuery || debouncedSearch);

    const handleResetFilters = () => {
        setStatusFilter("ALL");
        setCategoryFilter("ALL");
        setPriorityFilter("ALL");
        setNeedsReplyOnly(false);
        setSearchQuery("");
        setPage(1);
    };

    return (
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            <AdminTicketMetricsCards metrics={metrics} isLoading={isMetricsLoading} />

            <AdminDataTableCard
                title="Support Ticket Queue"
                subtitle="Review customer support requests, inspect linked orders/payments, and respond in real time."
                isLoading={isQueueLoading}
                isFetching={isQueueFetching}
                hasData={tickets.length > 0}
                errorMessage={
                    queueError
                        ? queueError instanceof Error
                            ? queueError.message
                            : "Failed to load support tickets."
                        : null
                }
                onRetry={() => void refetchQueue()}
                loadingLabel="Loading support queue..."
                emptyTitle={
                    hasActiveFilters
                        ? "No matching support tickets"
                        : "Support queue is clear"
                }
                emptyDescription={
                    hasActiveFilters
                        ? "Try adjusting your status, priority, category, or search filters."
                        : "New user support tickets will appear here automatically."
                }
                emptyActionLabel={hasActiveFilters ? "Reset Filters" : undefined}
                onEmptyAction={hasActiveFilters ? handleResetFilters : undefined}
                emptyIcon={
                    <svg
                        className="w-7 h-7 text-text-secondary opacity-60"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        strokeWidth="1.6"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"
                        />
                    </svg>
                }
                headerActions={
                    <>
                        <button
                            type="button"
                            onClick={() => {
                                setNeedsReplyOnly((prev) => !prev);
                                setPage(1);
                            }}
                            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                needsReplyOnly
                                    ? "bg-amber-500/15 text-amber-400 border-amber-500/40"
                                    : "bg-panel-2 text-text-secondary border-border-muted hover:text-text-primary"
                            }`}
                        >
                            <span
                                className={`w-2 h-2 rounded-full ${
                                    needsReplyOnly
                                        ? "bg-amber-400 animate-pulse"
                                        : "bg-text-secondary/60"
                                }`}
                            />
                            <span>Needs Admin Reply</span>
                            {typeof metrics?.awaitingAdminReplyCount === "number" && (
                                <span className="px-1.5 py-0.2 rounded bg-panel text-[10px] font-bold">
                                    {metrics.awaitingAdminReplyCount}
                                </span>
                            )}
                        </button>

                        <RefreshButton
                            variant="admin"
                            isRefreshing={isQueueFetching}
                            onClick={() => {
                                void refetchQueue();
                                void refetchMetrics();
                            }}
                            label="Refresh"
                            title="Refresh support queue"
                        />
                    </>
                }
                filters={
                    <div className="space-y-3 pt-1">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {STATUS_TABS.map((tab) => {
                                    const isActive = statusFilter === tab.value;
                                    return (
                                        <button
                                            key={tab.value}
                                            type="button"
                                            onClick={() => {
                                                setStatusFilter(tab.value);
                                                setPage(1);
                                            }}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                                isActive
                                                    ? "bg-primary-green/15 text-primary-green border-primary-green/40"
                                                    : "bg-panel-2 text-text-secondary border-border-muted hover:text-text-primary"
                                            }`}
                                        >
                                            {tab.label}
                                        </button>
                                    );
                                })}
                            </div>

                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="text-xs text-text-secondary hover:text-primary-green transition-colors flex items-center gap-1 self-start sm:self-auto cursor-pointer shrink-0"
                                >
                                    <svg
                                        className="w-3.5 h-3.5"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth="2"
                                            d="M6 18L18 6M6 6l12 12"
                                        />
                                    </svg>
                                    <span>Clear Filters</span>
                                </button>
                            )}
                        </div>

                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                            <SearchInput
                                variant="admin"
                                inputSize="md"
                                value={searchQuery}
                                onChange={(val) => {
                                    setSearchQuery(val);
                                    setPage(1);
                                }}
                                placeholder="Search TKT-#, subject, user name, email, or user ID..."
                                containerClassName="w-full md:w-96"
                            />

                            <div className="flex items-center gap-2.5 flex-wrap">
                                <select
                                    value={categoryFilter}
                                    onChange={(e) => {
                                        setCategoryFilter(e.target.value as CategoryFilter);
                                        setPage(1);
                                    }}
                                    aria-label="Filter by category"
                                    className="bg-panel-2 border border-border-muted rounded-lg px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-primary-green cursor-pointer"
                                >
                                    <option value="ALL">All Categories</option>
                                    {TICKET_CATEGORIES.map((cat) => (
                                        <option key={cat.value} value={cat.value}>
                                            {cat.label}
                                        </option>
                                    ))}
                                </select>

                                <select
                                    value={priorityFilter}
                                    onChange={(e) => {
                                        setPriorityFilter(e.target.value as PriorityFilter);
                                        setPage(1);
                                    }}
                                    aria-label="Filter by priority"
                                    className="bg-panel-2 border border-border-muted rounded-lg px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-primary-green cursor-pointer"
                                >
                                    <option value="ALL">All Priorities</option>
                                    {TICKET_PRIORITIES.map((p) => (
                                        <option key={p.value} value={p.value}>
                                            {p.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>
                }
                page={page}
                totalPages={totalPages}
                totalItems={totalTickets}
                pageSize={PAGE_LIMIT}
                itemCount={tickets.length}
                itemLabel="tickets"
                onPageChange={setPage}
                viewportClassName="h-[calc(100vh-440px)] min-h-[280px] custom-scrollbar"
            >
                <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-panel-2 border-b border-border-muted">
                        <tr className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                            <th className="py-3 px-4 bg-panel-2">Ticket</th>
                            <th className="py-3 px-4 bg-panel-2">Subject &amp; Category</th>
                            <th className="py-3 px-4 bg-panel-2">User</th>
                            <th className="py-3 px-4 bg-panel-2">Priority</th>
                            <th className="py-3 px-4 bg-panel-2">Status</th>
                            <th className="py-3 px-4 bg-panel-2">Last Reply</th>
                            <th className="py-3 px-4 bg-panel-2 text-right">Updated</th>
                        </tr>
                    </thead>
                    <tbody className="text-xs divide-y divide-border-muted/60">
                        {tickets.map((ticket) => {
                            const fullName =
                                `${ticket.user.firstName} ${ticket.user.lastName}`.trim() ||
                                "User";
                            const { date, time } = formatSplitDateTime(ticket.lastMessageAt, {
                                hour12: true,
                            });
                            const isAwaitingAdmin =
                                ticket.lastMessageBy === "USER" &&
                                (ticket.status === "OPEN" || ticket.status === "IN_PROGRESS");

                            return (
                                <tr
                                    key={ticket.id}
                                    tabIndex={0}
                                    onClick={() => setSelectedTicketId(ticket.id)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            setSelectedTicketId(ticket.id);
                                        }
                                    }}
                                    className="hover:bg-panel-2/50 focus:outline-none focus:bg-panel-2/50 transition-colors cursor-pointer group"
                                >
                                    <td className="py-3.5 px-4 whitespace-nowrap align-top">
                                        <div className="flex items-center gap-1.5">
                                            <span className="font-mono font-semibold text-text-primary group-hover:text-primary-green transition-colors">
                                                {ticket.ticketNumber}
                                            </span>
                                            {isAwaitingAdmin && (
                                                <span
                                                    className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                                                    title="Needs Admin Reply"
                                                />
                                            )}
                                        </div>
                                        {ticket.reopenCount > 0 && (
                                            <div className="mt-1">
                                                <TicketReopenBadge
                                                    reopenCount={ticket.reopenCount}
                                                    variant="admin"
                                                />
                                            </div>
                                        )}
                                    </td>

                                    <td className="py-3.5 px-4 align-top max-w-xs">
                                        <p className="font-semibold text-text-primary truncate group-hover:text-primary-green transition-colors">
                                            {ticket.subject}
                                        </p>
                                        <div className="mt-1">
                                            <TicketCategoryChip
                                                category={ticket.category}
                                                variant="admin"
                                                compact
                                            />
                                        </div>
                                    </td>

                                    <td className="py-3.5 px-4 align-top">
                                        <div className="flex items-center gap-2.5 min-w-[160px]">
                                            <UserAvatar
                                                src={ticket.user.profileImage}
                                                firstName={ticket.user.firstName}
                                                lastName={ticket.user.lastName}
                                                size="sm"
                                            />
                                            <div className="min-w-0">
                                                <p className="font-medium text-text-primary truncate">
                                                    {fullName}
                                                </p>
                                                <p className="text-[11px] text-text-secondary truncate max-w-[180px]">
                                                    {ticket.user.email}
                                                </p>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="py-3.5 px-4 whitespace-nowrap align-top">
                                        <TicketPriorityBadge
                                            priority={ticket.priority}
                                            variant="admin"
                                        />
                                    </td>

                                    <td className="py-3.5 px-4 whitespace-nowrap align-top">
                                        <TicketStatusBadge
                                            status={ticket.status}
                                            variant="admin"
                                        />
                                    </td>

                                    <td className="py-3.5 px-4 whitespace-nowrap align-top">
                                        <span
                                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                                                ticket.lastMessageBy === "USER"
                                                    ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                                    : ticket.lastMessageBy === "ADMIN"
                                                    ? "bg-primary-green/10 text-primary-green border-primary-green/25"
                                                    : "bg-panel-2 text-text-secondary border-border-muted"
                                            }`}
                                        >
                                            {ticket.lastMessageBy}
                                        </span>
                                    </td>

                                    <td className="py-3.5 px-4 whitespace-nowrap text-right align-top">
                                        <p className="font-medium text-text-primary">
                                            {formatRelativeTime(ticket.lastMessageAt)}
                                        </p>
                                        <p className="text-[11px] text-text-secondary mt-0.5">
                                            {date} · {time}
                                        </p>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </AdminDataTableCard>

            <AdminTicketWorkspaceDrawer
                ticketId={selectedTicketId}
                onClose={() => setSelectedTicketId(null)}
            />
        </main>
    );
}
