import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
    PaginationBar,
    RefreshButton,
    SearchInput,
    SkeletonRows,
} from "@/components/ui";
import { useDebouncedValue } from "@/hooks";
import {
    TICKET_CATEGORIES,
    TICKET_STATUSES,
    TicketCategoryChip,
    TicketPriorityBadge,
    TicketReopenBadge,
    TicketStatusBadge,
    useUserTicketsQuery,
    type TicketCategory,
    type TicketStatus,
} from "@/features/tickets";
import { formatRelativeTime } from "@/utils";
import { CreateTicketModal } from "../components/tickets/CreateTicketModal";
import { UserTicketDetailView } from "../components/tickets/UserTicketDetailView";

type StatusFilter = "ALL" | TicketStatus;
type CategoryFilter = "ALL" | TicketCategory;

const PAGE_LIMIT = 10;

const STATUS_FILTER_PILLS: Array<{ value: StatusFilter; label: string }> = [
    { value: "ALL", label: "All" },
    ...TICKET_STATUSES.map((s) => ({ value: s.value, label: s.userLabel })),
];

export function MyTicketsPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const selectedTicketId = searchParams.get("ticketId");

    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
    const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebouncedValue(searchQuery, 300, {
        flushEmptyString: true,
    });
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    const { data, isLoading, isFetching, isError, error, refetch } =
        useUserTicketsQuery({
            page,
            limit: PAGE_LIMIT,
            status: statusFilter,
            category: categoryFilter,
            search: debouncedSearch || undefined,
        });

    const tickets = data?.tickets ?? [];
    const total = data?.pagination?.total ?? 0;
    const totalPages = Math.max(1, data?.pagination?.totalPages ?? 1);
    const startRow =
        total > 0 && tickets.length > 0 ? (page - 1) * PAGE_LIMIT + 1 : 0;
    const endRow = Math.min(page * PAGE_LIMIT, total);
    const hasActiveFilters =
        statusFilter !== "ALL" ||
        categoryFilter !== "ALL" ||
        Boolean(debouncedSearch);

    const openTicket = (ticketId: string) => {
        const next = new URLSearchParams(searchParams);
        next.set("ticketId", ticketId);
        setSearchParams(next);
    };

    const closeTicketDetail = () => {
        const next = new URLSearchParams(searchParams);
        next.delete("ticketId");
        setSearchParams(next);
    };

    const handleResetFilters = () => {
        setStatusFilter("ALL");
        setCategoryFilter("ALL");
        setSearchQuery("");
        setPage(1);
    };

    if (selectedTicketId) {
        return (
            <UserTicketDetailView
                ticketId={selectedTicketId}
                onBack={closeTicketDetail}
            />
        );
    }

    const showFreshEmptyState =
        !isLoading && !isError && tickets.length === 0 && !hasActiveFilters;

    return (
        <div className="flex flex-col lg:flex-1 lg:min-h-0 lg:-mb-4 space-y-4 animate-in fade-in duration-150">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                <div>
                    <h1 className="text-xl md:text-2xl font-bold text-dash-text tracking-tight">
                        My Tickets
                    </h1>
                    <p className="text-xs text-dash-text-muted mt-0.5">
                        Track support requests, payment queries, and order disputes in real time.
                    </p>
                </div>

                <div className="flex items-center gap-4 self-start sm:self-auto">
                    <button
                        type="button"
                        onClick={() => setIsCreateModalOpen(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-green hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                        <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M12 5v14M5 12h14" />
                        </svg>
                        <span>Raise Ticket</span>
                    </button>
                    <RefreshButton
                        variant="dash"
                        isRefreshing={isFetching}
                        onClick={() => void refetch()}
                        title="Refresh tickets"
                    />
                </div>
            </header>

            {showFreshEmptyState ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center max-w-md mx-auto py-12">
                    <div className="w-16 h-16 rounded-full bg-dash-panel-2 flex items-center justify-center text-primary-green mb-4">
                        <svg
                            className="w-8 h-8"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="1.5"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-5.25h5.25M7.5 15h3M3.375 5.25c-.621 0-1.125.504-1.125 1.125v3.026a2.999 2.999 0 0 1 0 5.198v3.026c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125v-3.026a2.999 2.999 0 0 1 0-5.198V6.375c0-.621-.504-1.125-1.125-1.125H3.375Z"
                            />
                        </svg>
                    </div>
                    <h2 className="text-xl font-semibold text-dash-text mb-2">
                        Helpdesk &amp; Support Tickets
                    </h2>
                    <p className="text-sm text-dash-text-muted mb-6">
                        Track your open support requests, queries, and dispute tickets in real-time.
                    </p>
                    <button
                        type="button"
                        onClick={() => setIsCreateModalOpen(true)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors cursor-pointer shadow-sm"
                    >
                        <span>+ Raise Ticket</span>
                    </button>
                </div>
            ) : (
                <section className="flex-1 flex flex-col rounded-xl border border-dash-border bg-dash-card/50 overflow-hidden min-h-0">
                    {/* Filters bar */}
                    <div className="p-3.5 sm:p-4 border-b border-dash-border bg-dash-panel-2/25 shrink-0">
                        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {STATUS_FILTER_PILLS.map((pill) => {
                                    const isActive = statusFilter === pill.value;
                                    return (
                                        <button
                                            key={pill.value}
                                            type="button"
                                            onClick={() => {
                                                setStatusFilter(pill.value);
                                                setPage(1);
                                            }}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                                isActive
                                                    ? "bg-primary-green/15 text-primary-green border-primary-green/40"
                                                    : "bg-dash-panel-2 text-dash-text-muted border-dash-border hover:text-dash-text"
                                            }`}
                                        >
                                            {pill.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                                <select
                                    value={categoryFilter}
                                    onChange={(e) => {
                                        setCategoryFilter(e.target.value as CategoryFilter);
                                        setPage(1);
                                    }}
                                    aria-label="Filter by category"
                                    className="bg-dash-panel-2 border border-dash-border rounded-md px-3 py-1.5 text-xs text-dash-text focus:outline-none focus:border-primary-green cursor-pointer"
                                >
                                    <option value="ALL">All Categories</option>
                                    {TICKET_CATEGORIES.map((cat) => (
                                        <option key={cat.value} value={cat.value}>
                                            {cat.label}
                                        </option>
                                    ))}
                                </select>

                                <SearchInput
                                    variant="dash"
                                    inputSize="sm"
                                    value={searchQuery}
                                    onChange={(val) => {
                                        setSearchQuery(val);
                                        setPage(1);
                                    }}
                                    placeholder="Search TKT-# or subject..."
                                    containerClassName="w-full sm:w-60"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Ticket list */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-dash-border/70">
                        {isLoading && tickets.length === 0 ? (
                            <div className="px-4">
                                <SkeletonRows
                                    rows={5}
                                    columnWidths={["w-24", "w-56", "w-24", "w-20", "w-16"]}
                                />
                            </div>
                        ) : isError ? (
                            <div className="py-14 px-6 text-center space-y-2">
                                <p className="text-sm font-medium text-rose-400">
                                    {error instanceof Error
                                        ? error.message
                                        : "Failed to load support tickets."}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => void refetch()}
                                    className="px-3.5 py-1.5 rounded-lg bg-dash-panel-2 border border-dash-border text-xs font-medium text-dash-text hover:border-primary-green transition-colors cursor-pointer"
                                >
                                    Retry
                                </button>
                            </div>
                        ) : tickets.length === 0 ? (
                            <div className="py-14 px-6 text-center space-y-2.5">
                                <p className="text-sm font-semibold text-dash-text">
                                    No matching tickets found
                                </p>
                                <p className="text-xs text-dash-text-muted">
                                    Try clearing your status, category, or search filters.
                                </p>
                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        onClick={handleResetFilters}
                                        className="px-3.5 py-1.5 rounded-lg bg-dash-panel-2 border border-dash-border text-xs font-medium text-dash-text hover:border-primary-green transition-colors cursor-pointer"
                                    >
                                        Clear Filters
                                    </button>
                                )}
                            </div>
                        ) : (
                            tickets.map((ticket) => {
                                const needsAttention =
                                    ticket.lastMessageBy === "ADMIN" &&
                                    (ticket.status === "WAITING_ON_USER" ||
                                        ticket.status === "RESOLVED");

                                return (
                                    <button
                                        key={ticket.id}
                                        type="button"
                                        onClick={() => openTicket(ticket.id)}
                                        className="w-full text-left px-4 sm:px-5 py-3.5 hover:bg-dash-panel-2/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer group"
                                    >
                                        <div className="min-w-0 flex-1 space-y-1.5">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-xs font-mono font-semibold text-dash-text-muted group-hover:text-dash-text transition-colors">
                                                    {ticket.ticketNumber}
                                                </span>
                                                <TicketCategoryChip
                                                    category={ticket.category}
                                                    variant="dash"
                                                    compact
                                                />
                                                <TicketPriorityBadge
                                                    priority={ticket.priority}
                                                    variant="dash"
                                                />
                                                <TicketReopenBadge
                                                    reopenCount={ticket.reopenCount}
                                                    variant="dash"
                                                />
                                                {needsAttention && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary-green/15 text-primary-green border border-primary-green/30">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-primary-green animate-pulse" />
                                                        Support Replied
                                                    </span>
                                                )}
                                            </div>

                                            <p className="text-sm font-semibold text-dash-text group-hover:text-primary-green transition-colors truncate">
                                                {ticket.subject}
                                            </p>
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                            <div className="flex sm:flex-col items-center sm:items-end gap-1.5">
                                                <TicketStatusBadge
                                                    status={ticket.status}
                                                    variant="dash"
                                                />
                                                <span className="text-[11px] text-dash-text-muted tabular-nums">
                                                    Updated {formatRelativeTime(ticket.lastMessageAt)}
                                                </span>
                                            </div>

                                            <svg
                                                className="w-4 h-4 text-dash-text-muted/50 group-hover:text-primary-green group-hover:translate-x-0.5 transition-all hidden sm:block"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                                strokeWidth="2"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    d="m8.25 4.5 7.5 7.5-7.5 7.5"
                                                />
                                            </svg>
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </div>

                    {total > 0 && (
                        <PaginationBar
                            variant="dash"
                            mode="numbered"
                            page={page}
                            totalPages={totalPages}
                            isLoading={isFetching}
                            onPageChange={setPage}
                            className="p-4 sm:p-5"
                            summary={
                                <span>
                                    Showing page {page} (rows {startRow} -{" "}
                                    {endRow} out of {total})
                                </span>
                            }
                        />
                    )}
                </section>
            )}

            <CreateTicketModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onCreated={(created) => openTicket(created.id)}
            />
        </div>
    );
}
