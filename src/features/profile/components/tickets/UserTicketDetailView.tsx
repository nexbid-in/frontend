import { useState, type FC } from "react";
import { ConfirmModal, RefreshButton, Spinner } from "@/components/ui";
import {
    TicketCategoryChip,
    TicketLinkedContextCard,
    TicketMessageThread,
    TicketPriorityBadge,
    TicketReopenBadge,
    TicketReplyComposer,
    TicketStatusBadge,
    useCloseTicketMutation,
    useReplyUserTicketMutation,
    useUserTicketDetailQuery,
    type TicketStatus,
} from "@/features/tickets";
import { formatDateTimeINR, formatRelativeTime } from "@/utils";

const TURN_STATUS_META: Record<TicketStatus, { label: string; dotClass: string }> = {
    OPEN: { label: "Awaiting support reply", dotClass: "bg-blue-400" },
    IN_PROGRESS: { label: "Support is reviewing", dotClass: "bg-indigo-400" },
    WAITING_ON_USER: { label: "Waiting for your reply", dotClass: "bg-amber-400" },
    RESOLVED: { label: "Auto-closes in 3 days", dotClass: "bg-emerald-400" },
    CLOSED: { label: "Ticket closed", dotClass: "bg-zinc-400" },
};

interface UserTicketDetailViewProps {
    ticketId: string;
    onBack: () => void;
}

export const UserTicketDetailView: FC<UserTicketDetailViewProps> = ({
    ticketId,
    onBack,
}) => {
    const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);

    const {
        data: ticket,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useUserTicketDetailQuery(ticketId);

    const replyMutation = useReplyUserTicketMutation(ticketId);
    const closeMutation = useCloseTicketMutation();

    const handleConfirmClose = async () => {
        if (!ticket || closeMutation.isPending) return;
        try {
            await closeMutation.mutateAsync(ticket.id);
            setIsCloseModalOpen(false);
        } catch {
            // Toast handled by hook
        }
    };

    if (isLoading && !ticket) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center py-16 gap-3">
                <Spinner size="lg" className="text-primary-green" />
                <p className="text-xs text-dash-text-muted">
                    Loading ticket conversation...
                </p>
            </div>
        );
    }

    if (isError || !ticket) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center py-16 text-center space-y-3">
                <p className="text-sm font-semibold text-dash-text">
                    Could not load support ticket
                </p>
                <p className="text-xs text-dash-text-muted max-w-sm">
                    {error instanceof Error
                        ? error.message
                        : "This ticket may have been removed or is unavailable."}
                </p>
                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={onBack}
                        className="px-3.5 py-2 rounded-lg border border-dash-border bg-dash-panel-2 text-xs font-medium text-dash-text hover:border-primary-green/50 transition-colors cursor-pointer"
                    >
                        Back to My Tickets
                    </button>
                    <button
                        type="button"
                        onClick={() => void refetch()}
                        className="px-3.5 py-2 rounded-lg bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    const canClose = ticket.status !== "CLOSED";
    const isResolved = ticket.status === "RESOLVED";
    const isReopenLimitReached = isResolved && ticket.reopenCount >= 3;
    const isWaitingOnUser = ticket.status === "WAITING_ON_USER";
    const hasLinkedContext = Boolean(ticket.relatedOrder || ticket.relatedPaymentOrder);
    const turnIndicator = TURN_STATUS_META[ticket.status];

    return (
        <div className="flex flex-col lg:flex-1 lg:min-h-0 lg:-mb-4 gap-3 animate-in fade-in duration-150">
            {/* Compact Top Workspace Header */}
            <header className="flex flex-col shrink-0">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <button
                            type="button"
                            onClick={onBack}
                            aria-label="Back to My Tickets"
                            title="Back to My Tickets"
                            className="p-1.5 rounded-md border border-dash-border bg-dash-card text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer flex items-center justify-center"
                        >
                            <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="2"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
                                />
                            </svg>
                        </button>

                        <span className="text-xs font-mono font-semibold text-dash-text">
                            {ticket.ticketNumber}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <RefreshButton
                            variant="dash"
                            isRefreshing={isFetching}
                            onClick={() => void refetch()}
                            title="Refresh conversation"
                        />
                        {canClose && (
                            <button
                                type="button"
                                onClick={() => setIsCloseModalOpen(true)}
                                disabled={closeMutation.isPending}
                                className={
                                    isResolved
                                        ? "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary-green/40 bg-primary-green/12 hover:bg-primary-green/20 text-xs font-semibold text-primary-green transition-colors cursor-pointer disabled:opacity-50"
                                        : "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dash-border bg-dash-panel-2 hover:border-rose-500/40 hover:text-rose-400 text-xs font-medium text-dash-text-muted transition-colors cursor-pointer disabled:opacity-50"
                                }
                            >
                                {isResolved ? "Confirm & Close" : "Close Ticket"}
                            </button>
                        )}
                    </div>
                </div>
            </header>

            {/* 2-Column Workspace */}
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Left Ticket Details & Context Sidebar */}
                <aside className="lg:col-span-4 flex flex-col lg:min-h-0 rounded-xl border border-dash-border bg-dash-card/50 overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-dash-border/80 bg-dash-panel-2/40 flex items-center justify-between shrink-0">
                        <h2 className="text-xs sm:text-sm font-semibold text-dash-text">
                            Ticket Details
                        </h2>
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 space-y-4 text-xs">
                        <dl className="divide-y divide-dash-border/60">
                            <div className="flex items-center justify-between gap-2 pb-2.5">
                                <dt className="text-dash-text-muted">Status</dt>
                                <dd>
                                    <TicketStatusBadge
                                        status={ticket.status}
                                        variant="dash"
                                    />
                                </dd>
                            </div>

                            <div className="flex items-center justify-between gap-2 py-2.5">
                                <dt className="text-dash-text-muted">Priority</dt>
                                <dd>
                                    <TicketPriorityBadge
                                        priority={ticket.priority}
                                        variant="dash"
                                    />
                                </dd>
                            </div>

                            <div className="flex items-center justify-between gap-2 py-2.5">
                                <dt className="text-dash-text-muted">Category</dt>
                                <dd>
                                    <TicketCategoryChip
                                        category={ticket.category}
                                        variant="dash"
                                    />
                                </dd>
                            </div>

                            {ticket.reopenCount > 0 && (
                                <div className="flex items-center justify-between gap-2 py-2.5">
                                    <dt className="text-dash-text-muted">Reopened</dt>
                                    <dd>
                                        <TicketReopenBadge
                                            reopenCount={ticket.reopenCount}
                                            variant="dash"
                                        />
                                    </dd>
                                </div>
                            )}

                            <div className="flex items-center justify-between gap-2 py-2.5">
                                <dt className="text-dash-text-muted">Created</dt>
                                <dd className="text-dash-text font-medium tabular-nums">
                                    {formatDateTimeINR(ticket.createdAt)}
                                </dd>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-2.5">
                                <dt className="text-dash-text-muted">Last Activity</dt>
                                <dd
                                    className="text-dash-text font-medium tabular-nums"
                                    title={formatDateTimeINR(ticket.lastMessageAt)}
                                >
                                    {formatRelativeTime(ticket.lastMessageAt)}
                                </dd>
                            </div>
                        </dl>

                        {hasLinkedContext && (
                            <div className="pt-4 border-t border-dash-border/80">
                                <TicketLinkedContextCard
                                    relatedOrder={ticket.relatedOrder}
                                    relatedPaymentOrder={ticket.relatedPaymentOrder}
                                    variant="dash"
                                    compact
                                    embedded
                                />
                            </div>
                        )}
                    </div>
                </aside>

                {/* Main Conversation Column */}
                <section className="lg:col-span-8 flex flex-col min-h-[420px] lg:min-h-0 rounded-xl border border-dash-border bg-dash-card/50 overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-dash-border/80 bg-dash-panel-2/40 flex items-center justify-between gap-3 shrink-0">
                        <h1
                            className="text-xs sm:text-sm font-semibold text-dash-text truncate min-w-0 flex-1"
                            title={ticket.subject}
                        >
                            {ticket.subject}
                        </h1>
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-dash-text-muted shrink-0">
                            <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${turnIndicator.dotClass}`}
                            />
                            <span className="hidden sm:inline">{turnIndicator.label}</span>
                        </span>
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-4 sm:px-5 py-5">
                        <TicketMessageThread
                            messages={ticket.messages}
                            perspective="USER"
                            variant="dash"
                        />
                    </div>

                    <div className="px-3 py-2.5 border-t border-dash-border bg-dash-panel-2/25 space-y-2 shrink-0">
                        {isResolved && !isReopenLimitReached && (
                            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-dash-text">
                                <svg
                                    className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    strokeWidth="2"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                                    />
                                </svg>
                                <p className="leading-relaxed">
                                    This ticket is marked as{" "}
                                    <span className="font-semibold text-emerald-500">
                                        Resolved
                                    </span>{" "}
                                    and will automatically close after{" "}
                                    <span className="font-semibold">
                                        3 days of inactivity
                                    </span>
                                    . Send a reply below if your issue isn&apos;t fixed (this
                                    will reopen the ticket), or confirm &amp; close it.
                                </p>
                            </div>
                        )}

                        {isReopenLimitReached && (
                            <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-dash-text">
                                <svg
                                    className="w-4 h-4 shrink-0 mt-0.5 text-amber-400"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    strokeWidth="2"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
                                    />
                                </svg>
                                <p className="leading-relaxed">
                                    This ticket has reached the maximum reopen limit{" "}
                                    <span className="font-semibold text-amber-400">
                                        (3/3)
                                    </span>
                                    . Please close this ticket and create a new follow-up
                                    ticket referencing{" "}
                                    <span className="font-mono font-semibold">
                                        {ticket.ticketNumber}
                                    </span>
                                    .
                                </p>
                            </div>
                        )}

                        {isWaitingOnUser && (
                            <p className="text-[11px] text-amber-400/90 px-1">
                                Support is waiting for your reply — sending a message moves
                                this ticket back to{" "}
                                <span className="font-semibold">In Progress</span>.
                            </p>
                        )}

                        {!isReopenLimitReached && (
                            <TicketReplyComposer
                                status={ticket.status}
                                isSubmitting={replyMutation.isPending}
                                variant="dash"
                                closedBannerText="This ticket is closed. Raise a new ticket if you still need assistance."
                                placeholder="Write a follow-up message to NexBid Support..."
                                onSubmit={async ({ body, files }) => {
                                    await replyMutation.mutateAsync({
                                        payload: { body },
                                        files,
                                    });
                                }}
                            />
                        )}
                    </div>
                </section>
            </div>

            <ConfirmModal
                isOpen={isCloseModalOpen}
                title={isResolved ? "Confirm & Close Ticket" : "Close Support Ticket"}
                message={`Are you sure you want to close ${ticket.ticketNumber}? Closed tickets cannot receive new replies.`}
                confirmText={
                    closeMutation.isPending
                        ? "Closing..."
                        : isResolved
                        ? "Confirm & Close"
                        : "Close Ticket"
                }
                cancelText="Keep Open"
                confirmButtonVariant={isResolved ? "success" : "danger"}
                onConfirm={() => void handleConfirmClose()}
                onCancel={() => setIsCloseModalOpen(false)}
            />
        </div>
    );
};
