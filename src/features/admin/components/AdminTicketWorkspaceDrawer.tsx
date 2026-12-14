import { useId, type FC } from "react";
import {
    DrawerShell,
    ModalCloseButton,
    RefreshButton,
    Spinner,
    StatusBadge,
    UserAvatar,
} from "@/components/ui";
import { useCopyToClipboard } from "@/hooks";
import {
    ADMIN_STATUS_CHANGE_OPTIONS,
    TICKET_PRIORITIES,
    TicketCategoryChip,
    TicketLinkedContextCard,
    TicketMessageThread,
    TicketPriorityBadge,
    TicketReplyComposer,
    TicketStatusBadge,
    useAdminTicketDetailQuery,
    useReplyAdminTicketMutation,
    useUpdateAdminTicketStatusMutation,
    type TicketPriority,
    type TicketStatus,
} from "@/features/tickets";
import { formatDateTimeINR, formatINR } from "@/utils";

interface AdminTicketWorkspaceDrawerProps {
    ticketId: string | null;
    onClose: () => void;
}

export const AdminTicketWorkspaceDrawer: FC<AdminTicketWorkspaceDrawerProps> = ({
    ticketId,
    onClose,
}) => {
    const titleId = useId();
    const { copiedKey, copy: copyToClipboard } = useCopyToClipboard();

    const {
        data: ticket,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useAdminTicketDetailQuery(ticketId);

    const activeId = ticketId ?? "";
    const replyMutation = useReplyAdminTicketMutation(activeId);
    const updateStatusMutation = useUpdateAdminTicketStatusMutation(activeId);

    if (!ticketId) {
        return (
            <DrawerShell isOpen={false} onClose={onClose}>
                {null}
            </DrawerShell>
        );
    }

    const isClosed = ticket?.status === "CLOSED";
    const fullName = ticket
        ? `${ticket.user.firstName} ${ticket.user.lastName}`.trim() || "User"
        : "";

    const handleStatusChange = async (nextStatus: TicketStatus) => {
        if (!ticket || isClosed || nextStatus === ticket.status || nextStatus === "OPEN") {
            return;
        }
        try {
            await updateStatusMutation.mutateAsync({ status: nextStatus });
        } catch {
            // Toast handled by hook
        }
    };

    const handlePriorityChange = async (nextPriority: TicketPriority) => {
        if (!ticket || isClosed || nextPriority === ticket.priority) {
            return;
        }
        try {
            await updateStatusMutation.mutateAsync({ priority: nextPriority });
        } catch {
            // Toast handled by hook
        }
    };

    return (
        <DrawerShell
            isOpen
            onClose={onClose}
            ariaLabelledBy={titleId}
            backdropClassName="bg-black/65 backdrop-blur-xs"
            panelClassName="max-w-5xl bg-panel border-l border-border-muted h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200"
        >
            <header className="px-5 py-4 border-b border-border-muted flex items-center justify-between gap-4 shrink-0 bg-panel-2/40">
                <div className="min-w-0 flex-1">
                    {ticket ? (
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-panel border border-border-muted text-text-primary">
                                    {ticket.ticketNumber}
                                </span>
                                <TicketStatusBadge status={ticket.status} variant="admin" />
                                <TicketPriorityBadge priority={ticket.priority} variant="admin" />
                                <TicketCategoryChip category={ticket.category} variant="admin" />
                            </div>
                            <h2
                                id={titleId}
                                className="text-sm sm:text-base font-bold text-text-primary truncate"
                            >
                                {ticket.subject}
                            </h2>
                        </div>
                    ) : (
                        <h2
                            id={titleId}
                            className="text-sm font-semibold text-text-primary"
                        >
                            Support Ticket Workspace
                        </h2>
                    )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <RefreshButton
                        variant="admin"
                        isRefreshing={isFetching}
                        onClick={() => void refetch()}
                        title="Refresh ticket"
                    />
                    <ModalCloseButton
                        onClick={onClose}
                        ariaLabel="Close ticket workspace"
                        className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-panel-2 transition-colors cursor-pointer"
                        iconClassName="w-5 h-5"
                    />
                </div>
            </header>

            {isLoading && !ticket ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8">
                    <Spinner variant="ring" size="xl" />
                    <span className="text-xs text-text-secondary">
                        Loading ticket details...
                    </span>
                </div>
            ) : isError || !ticket ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center">
                    <p className="text-sm font-semibold text-red">
                        {error instanceof Error
                            ? error.message
                            : "Failed to load ticket details."}
                    </p>
                    <button
                        type="button"
                        onClick={() => void refetch()}
                        className="px-4 py-2 rounded-lg bg-panel-2 border border-border-muted text-xs font-medium text-text-primary hover:border-primary-green transition-colors cursor-pointer"
                    >
                        Retry
                    </button>
                </div>
            ) : (
                <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
                    {/* Main Conversation Thread + Reply Composer */}
                    <div className="lg:col-span-8 flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-border-muted">
                        <div className="flex-1 overflow-y-auto custom-scrollbar p-5">
                            <TicketMessageThread
                                messages={ticket.messages}
                                perspective="ADMIN"
                                variant="admin"
                            />
                        </div>

                        <div className="p-4 border-t border-border-muted bg-panel shrink-0">
                            <TicketReplyComposer
                                status={ticket.status}
                                isSubmitting={replyMutation.isPending}
                                variant="admin"
                                showNextStatusSelector
                                closedBannerText="This ticket is closed. Admins cannot reply to or modify closed tickets."
                                placeholder="Write a response to the user..."
                                onSubmit={async ({ body, files, nextStatus }) => {
                                    await replyMutation.mutateAsync({
                                        payload: { body, nextStatus },
                                        files,
                                    });
                                }}
                            />
                        </div>
                    </div>

                    {/* Right Context Inspector */}
                    <aside className="lg:col-span-4 overflow-y-auto custom-scrollbar p-5 space-y-5 bg-panel-2/20 text-xs">
                        {/* Status & Priority Controls */}
                        <section className="rounded-xl border border-border-muted bg-panel-2/50 p-4 space-y-3.5">
                            <div className="flex items-center justify-between">
                                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                                    Ticket Controls
                                </h3>
                                {updateStatusMutation.isPending && <Spinner size="sm" />}
                            </div>

                            <div className="space-y-3">
                                <div>
                                    <label className="block text-[11px] text-text-secondary mb-1">
                                        Status
                                    </label>
                                    <select
                                        value={ticket.status}
                                        onChange={(e) =>
                                            void handleStatusChange(
                                                e.target.value as TicketStatus
                                            )
                                        }
                                        disabled={isClosed || updateStatusMutation.isPending}
                                        className="w-full bg-panel border border-border-muted rounded-lg px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-primary-green cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {ticket.status === "OPEN" && (
                                            <option value="OPEN" disabled>
                                                Open
                                            </option>
                                        )}
                                        {ADMIN_STATUS_CHANGE_OPTIONS.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                    {ticket.status === "OPEN" && (
                                        <p className="text-[10px] text-text-secondary mt-1">
                                            Tickets cannot revert back to Open once moved.
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-[11px] text-text-secondary mb-1">
                                        Priority
                                    </label>
                                    <select
                                        value={ticket.priority}
                                        onChange={(e) =>
                                            void handlePriorityChange(
                                                e.target.value as TicketPriority
                                            )
                                        }
                                        disabled={isClosed || updateStatusMutation.isPending}
                                        className="w-full bg-panel border border-border-muted rounded-lg px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-primary-green cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {TICKET_PRIORITIES.map((p) => (
                                            <option key={p.value} value={p.value}>
                                                {p.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {isClosed && (
                                    <p className="text-[11px] text-text-secondary bg-panel border border-border-muted rounded-lg px-2.5 py-2">
                                        Closed tickets are locked against further status or priority changes.
                                    </p>
                                )}
                            </div>

                            <div className="pt-2 border-t border-border-muted/60 space-y-1 text-[11px] text-text-secondary">
                                <div className="flex justify-between gap-2">
                                    <span>Created:</span>
                                    <span className="text-text-primary">
                                        {formatDateTimeINR(ticket.createdAt)}
                                    </span>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <span>Last Activity:</span>
                                    <span className="text-text-primary">
                                        {formatDateTimeINR(ticket.lastMessageAt)}
                                    </span>
                                </div>
                                {ticket.resolvedAt && (
                                    <div className="flex justify-between gap-2">
                                        <span>Resolved:</span>
                                        <span className="text-green">
                                            {formatDateTimeINR(ticket.resolvedAt)}
                                        </span>
                                    </div>
                                )}
                                {ticket.closedAt && (
                                    <div className="flex justify-between gap-2">
                                        <span>Closed:</span>
                                        <span className="text-text-primary">
                                            {formatDateTimeINR(ticket.closedAt)}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* User Snapshot Card */}
                        <section className="rounded-xl border border-border-muted bg-panel-2/50 p-4 space-y-3">
                            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                                User Snapshot
                            </h3>

                            <div className="flex items-center gap-3">
                                <UserAvatar
                                    src={ticket.user.profileImage}
                                    firstName={ticket.user.firstName}
                                    lastName={ticket.user.lastName}
                                    size="md"
                                />
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-text-primary truncate">
                                        {fullName}
                                    </p>
                                    <p className="text-xs text-text-secondary truncate">
                                        {ticket.user.email}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-panel border border-border-muted">
                                <span className="font-mono text-[11px] text-text-secondary truncate">
                                    {ticket.user.id}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        void copyToClipboard(ticket.user.id, ticket.user.id)
                                    }
                                    className="text-[11px] font-medium text-primary-green hover:underline shrink-0 cursor-pointer"
                                >
                                    {copiedKey === ticket.user.id ? "Copied!" : "Copy"}
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-border-muted/60">
                                <div>
                                    <span className="block text-[11px] text-text-secondary mb-1">
                                        Account Status
                                    </span>
                                    <StatusBadge
                                        status={ticket.user.isBlocked ? "BLOCKED" : "ACTIVE"}
                                        variant="admin"
                                        label={ticket.user.isBlocked ? "Blocked" : "Active"}
                                    />
                                </div>

                                <div>
                                    <span className="block text-[11px] text-text-secondary mb-1">
                                        Wallet Status
                                    </span>
                                    <StatusBadge
                                        status={ticket.user.walletStatus}
                                        variant="admin"
                                    />
                                </div>

                                <div className="col-span-2 pt-1">
                                    <span className="block text-[11px] text-text-secondary">
                                        Wallet Balance
                                    </span>
                                    <span className="text-sm font-bold font-mono text-text-primary">
                                        ₹{formatINR(ticket.user.walletBalance)}
                                    </span>
                                </div>
                            </div>
                        </section>

                        {/* Linked Order / Payment Card */}
                        {(ticket.relatedOrder || ticket.relatedPaymentOrder) && (
                            <TicketLinkedContextCard
                                relatedOrder={ticket.relatedOrder}
                                relatedPaymentOrder={ticket.relatedPaymentOrder}
                                variant="admin"
                                compact
                            />
                        )}
                    </aside>
                </div>
            )}
        </DrawerShell>
    );
};
