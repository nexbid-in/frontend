import { useMemo, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    ConfirmModal,
    RefreshButton,
    SearchInput,
    Spinner,
    UserAvatar,
} from "@/components/ui";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { APP_ROUTES } from "@/constants/routes";
import { useDebouncedValue } from "@/hooks";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";
import { formatRelativeTime, formatSplitDateTime } from "@/utils";
import {
    REPORT_REASON_LABEL_MAP,
    REPORT_STATUS_FILTERS,
    adminCommunityService,
    communityService,
    type AdminCreateChannelRequestDTO,
    type AdminResolveReportRequestDTO,
    type AdminUpdateChannelRequestDTO,
    type AdminUserModerationRequestDTO,
    type CommunityChannelDTO,
    type CommunityMessageDTO,
    type CommunityReportDTO,
    type CommunityReportReason,
    type CommunityReportStatus,
} from "@/features/community";
import { adminService } from "../services/adminService";
import { AdminDataTableCard } from "../components/AdminDataTableCard";
import { ChannelFormModal } from "../components/community/ChannelFormModal";
import { ModerateUserModal } from "../components/community/ModerateUserModal";
import { ResolveReportModal } from "../components/community/ResolveReportModal";

type GovernanceTab = "reports" | "channels" | "moderation";
type ChannelAccessFilter = "ALL" | "ACTIVE" | "ARCHIVED";
type ReportStatusFilter = "ALL" | CommunityReportStatus;
type ReportReasonFilter = "ALL" | CommunityReportReason;

const REPORTS_PAGE_LIMIT = 20;

const REPORT_STATUS_BADGES: Record<CommunityReportStatus, string> = {
    PENDING: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    REVIEWED: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    DISMISSED: "bg-muted text-text-secondary border-border-muted",
};

function formatName(
    user?: { firstName?: string; lastName?: string } | null
): string {
    if (!user) return "Unknown";
    return `${user.firstName ?? ""} ${
        user.lastName && user.lastName !== "undefined" ? user.lastName : ""
    }`.trim() || "User";
}

export function AdminCommunityPage() {
    const dispatch = useAppDispatch();
    const queryClient = useQueryClient();

    const [activeTab, setActiveTab] = useState<GovernanceTab>("reports");

    // Reports Queue state
    const [reportsPage, setReportsPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState<ReportStatusFilter>("PENDING");
    const [reasonFilter, setReasonFilter] = useState<ReportReasonFilter>("ALL");
    const [reportToResolve, setReportToResolve] = useState<CommunityReportDTO | null>(null);

    // Channels state
    const [channelFilter, setChannelFilter] = useState<ChannelAccessFilter>("ALL");
    const [isChannelModalOpen, setIsChannelModalOpen] = useState(false);
    const [channelToEdit, setChannelToEdit] = useState<CommunityChannelDTO | null>(null);
    const [channelToToggleArchive, setChannelToToggleArchive] =
        useState<CommunityChannelDTO | null>(null);

    // Direct Moderation state
    const [selectedChannelId, setSelectedChannelId] = useState<string>("");
    const [messageToDelete, setMessageToDelete] = useState<CommunityMessageDTO | null>(
        null
    );
    const [userToModerate, setUserToModerate] = useState<{
        id: string;
        name: string;
    } | null>(null);
    const [userSearchQuery, setUserSearchQuery] = useState("");
    const debouncedUserSearch = useDebouncedValue(userSearchQuery, 300, {
        flushEmptyString: true,
    });

    const notifySuccess = (title: string, message: string) => {
        dispatch(showToast({ type: "success", title, message }));
    };

    const notifyError = (title: string, err: unknown, fallback: string) => {
        dispatch(
            showToast({
                type: "error",
                title,
                message: err instanceof Error ? err.message : fallback,
            })
        );
    };

    // Queries
    const {
        data: allChannels = [],
        isLoading: isChannelsLoading,
        isFetching: isChannelsFetching,
        refetch: refetchChannels,
    } = useQuery({
        queryKey: QUERY_KEYS.admin.communityChannels(),
        queryFn: adminCommunityService.getChannels,
    });

    const channels = useMemo(
        () => [...allChannels].sort((a, b) => a.sortOrder - b.sortOrder),
        [allChannels]
    );

    const activeChannels = useMemo(
        () => channels.filter((c) => !c.isArchived),
        [channels]
    );

    const archivedChannelsCount = useMemo(
        () => channels.filter((c) => c.isArchived).length,
        [channels]
    );

    const filteredChannels = useMemo(() => {
        if (channelFilter === "ACTIVE") return activeChannels;
        if (channelFilter === "ARCHIVED") return channels.filter((c) => c.isArchived);
        return channels;
    }, [channels, activeChannels, channelFilter]);

    const activeModerationChannelId =
        selectedChannelId || activeChannels[0]?.id || channels[0]?.id || "";

    const {
        data: reportsData,
        isLoading: isReportsLoading,
        isFetching: isReportsFetching,
        error: reportsError,
        refetch: refetchReports,
    } = useQuery({
        queryKey: QUERY_KEYS.admin.communityReports({
            page: reportsPage,
            limit: REPORTS_PAGE_LIMIT,
            status: statusFilter,
            reason: reasonFilter,
        }),
        queryFn: () =>
            adminCommunityService.getReports({
                page: reportsPage,
                limit: REPORTS_PAGE_LIMIT,
                status: statusFilter,
                reason: reasonFilter,
            }),
        placeholderData: keepPreviousData,
    });

    const {
        data: channelMessagesData,
        isLoading: isChannelMessagesLoading,
        isFetching: isChannelMessagesFetching,
        refetch: refetchChannelMessages,
    } = useQuery({
        queryKey: QUERY_KEYS.admin.communityChannelMessages(activeModerationChannelId),
        queryFn: () =>
            communityService.getChannelMessages(activeModerationChannelId, {
                limit: 40,
            }),
        enabled: activeTab === "moderation" && Boolean(activeModerationChannelId),
    });

    const { data: usersSearchData, isLoading: isUsersSearching } = useQuery({
        queryKey: QUERY_KEYS.admin.users({
            page: 1,
            limit: 8,
            search: debouncedUserSearch,
            status: "all",
        }),
        queryFn: () => adminService.getUsers(1, 8, debouncedUserSearch, "all"),
        enabled: activeTab === "moderation",
    });

    // Mutations
    const createChannelMutation = useMutation({
        mutationFn: (payload: AdminCreateChannelRequestDTO) =>
            adminCommunityService.createChannel(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.admin.communityChannels(),
            });
            setIsChannelModalOpen(false);
            notifySuccess("Channel Created", "New community channel is now live.");
        },
        onError: (err) => notifyError("Create Failed", err, "Could not create channel."),
    });

    const updateChannelMutation = useMutation({
        mutationFn: ({
            channelId,
            payload,
        }: {
            channelId: string;
            payload: AdminUpdateChannelRequestDTO;
        }) => adminCommunityService.updateChannel(channelId, payload),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.admin.communityChannels(),
            });
            setIsChannelModalOpen(false);
            setChannelToEdit(null);
            setChannelToToggleArchive(null);
            notifySuccess("Channel Updated", "Channel settings saved.");
        },
        onError: (err) => notifyError("Update Failed", err, "Could not update channel."),
    });

    const resolveReportMutation = useMutation({
        mutationFn: ({
            reportId,
            payload,
        }: {
            reportId: string;
            payload: AdminResolveReportRequestDTO;
        }) => adminCommunityService.resolveReport(reportId, payload),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.admin.communityReportsAll(),
            });
            if (activeModerationChannelId) {
                queryClient.invalidateQueries({
                    queryKey: QUERY_KEYS.admin.communityChannelMessages(
                        activeModerationChannelId
                    ),
                });
            }
            setReportToResolve(null);
            notifySuccess("Report Resolved", "Moderation action has been recorded.");
        },
        onError: (err) => notifyError("Resolution Failed", err, "Could not resolve report."),
    });

    const pinMutation = useMutation({
        mutationFn: ({
            messageId,
            isPinned,
        }: {
            messageId: string;
            isPinned: boolean;
        }) => adminCommunityService.pinMessage(messageId, isPinned),
        onSuccess: (_, vars) => {
            queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.admin.communityChannelMessages(
                    activeModerationChannelId
                ),
            });
            notifySuccess(
                vars.isPinned ? "Message Pinned" : "Message Unpinned",
                vars.isPinned
                    ? "Message pinned to channel."
                    : "Message removed from pins."
            );
        },
        onError: (err) => notifyError("Pin Failed", err, "Could not update pin state."),
    });

    const deleteMessageMutation = useMutation({
        mutationFn: (messageId: string) => adminCommunityService.deleteMessage(messageId),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.admin.communityChannelMessages(
                    activeModerationChannelId
                ),
            });
            queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.admin.communityReportsAll(),
            });
            setMessageToDelete(null);
            notifySuccess("Message Deleted", "The message has been removed.");
        },
        onError: (err) => notifyError("Delete Failed", err, "Could not delete message."),
    });

    const moderateUserMutation = useMutation({
        mutationFn: ({
            userId,
            payload,
        }: {
            userId: string;
            payload: AdminUserModerationRequestDTO;
        }) => adminCommunityService.moderateUser(userId, payload),
        onSuccess: () => {
            setUserToModerate(null);
            notifySuccess(
                "Moderation Applied",
                "User community access has been updated."
            );
        },
        onError: (err) =>
            notifyError("Moderation Failed", err, "Could not apply user moderation."),
    });

    const reports = reportsData?.reports ?? [];
    const reportsTotal = reportsData?.pagination?.total ?? 0;
    const reportsTotalPages = Math.max(1, reportsData?.pagination?.totalPages ?? 1);
    const channelMessages = channelMessagesData?.messages ?? [];

    return (
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h1 className="text-lg font-semibold text-text-primary">
                        Community Governance
                    </h1>
                    <p className="text-xs text-text-secondary mt-0.5">
                        Manage chat channels, review abuse reports, pin announcements, and
                        moderate community members.
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <a
                        href={APP_ROUTES.USER.COMMUNITY}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-panel-2 hover:bg-muted text-xs font-medium text-text-primary border border-border-muted transition-colors"
                    >
                        <span>Open Community</span>
                        <svg
                            className="w-3.5 h-3.5 text-text-secondary"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="2"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                            />
                        </svg>
                    </a>

                    <button
                        type="button"
                        onClick={() => {
                            setChannelToEdit(null);
                            setIsChannelModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                        <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="2"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 5v14M5 12h14"
                            />
                        </svg>
                        <span>New Channel</span>
                    </button>
                </div>
            </header>

            {/* Governance Tabs */}
            <div className="flex items-center gap-2 border-b border-border-muted pb-3">
                {(
                    [
                        { id: "reports", label: "Reports Queue" },
                        { id: "channels", label: "Channels" },
                        { id: "moderation", label: "Live Moderation" },
                    ] as const
                ).map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            activeTab === tab.id
                                ? "bg-primary-green/15 text-primary-green border-primary-green/40"
                                : "bg-panel text-text-secondary border-border-muted hover:text-text-primary"
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* 1. Reports Queue */}
            {activeTab === "reports" && (
                <AdminDataTableCard
                    title="Flagged Messages & Reports"
                    subtitle="Review user reports, delete violating posts, or mute repeat offenders."
                    isLoading={isReportsLoading}
                    isFetching={isReportsFetching}
                    hasData={reports.length > 0}
                    errorMessage={
                        reportsError
                            ? reportsError instanceof Error
                                ? reportsError.message
                                : "Failed to load community reports."
                            : null
                    }
                    onRetry={() => void refetchReports()}
                    loadingLabel="Loading community reports..."
                    emptyTitle="No reports found"
                    emptyDescription="There are no community reports matching the current filters."
                    headerActions={
                        <RefreshButton
                            variant="admin"
                            isRefreshing={isReportsFetching}
                            onClick={() => void refetchReports()}
                        />
                    }
                    filters={
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {REPORT_STATUS_FILTERS.map((f) => (
                                    <button
                                        key={f.value}
                                        type="button"
                                        onClick={() => {
                                            setStatusFilter(f.value);
                                            setReportsPage(1);
                                        }}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                            statusFilter === f.value
                                                ? "bg-primary-green/15 text-primary-green border-primary-green/40"
                                                : "bg-panel-2 text-text-secondary border-border-muted hover:text-text-primary"
                                        }`}
                                    >
                                        {f.label}
                                    </button>
                                ))}
                            </div>

                            <select
                                value={reasonFilter}
                                onChange={(e) => {
                                    setReasonFilter(e.target.value as ReportReasonFilter);
                                    setReportsPage(1);
                                }}
                                aria-label="Filter by reason"
                                className="bg-panel-2 border border-border-muted rounded-lg px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-primary-green cursor-pointer"
                            >
                                <option value="ALL">All Reasons</option>
                                {Object.entries(REPORT_REASON_LABEL_MAP).map(
                                    ([key, label]) => (
                                        <option key={key} value={key}>
                                            {label}
                                        </option>
                                    )
                                )}
                            </select>
                        </div>
                    }
                    page={reportsPage}
                    totalPages={reportsTotalPages}
                    totalItems={reportsTotal}
                    pageSize={REPORTS_PAGE_LIMIT}
                    itemCount={reports.length}
                    itemLabel="reports"
                    onPageChange={setReportsPage}
                    viewportClassName="h-[calc(100vh-410px)] min-h-[260px] custom-scrollbar"
                >
                    <table className="w-full text-left border-collapse">
                        <thead className="sticky top-0 z-10 bg-panel-2 border-b border-border-muted">
                            <tr className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                                <th className="py-3 px-4">Reason</th>
                                <th className="py-3 px-4">Message</th>
                                <th className="py-3 px-4">Reported User</th>
                                <th className="py-3 px-4">Reporter</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4">Reported At</th>
                                <th className="py-3 px-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="text-xs divide-y divide-border-muted/60">
                            {reports.map((rep) => {
                                const reportedId =
                                    rep.reportedUser?.id ??
                                    rep.message?.senderId ??
                                    rep.message?.sender?.id;
                                const reportedName =
                                    rep.message?.senderName?.trim() ||
                                    formatName(rep.reportedUser ?? rep.message?.sender);
                                const reporterName = formatName(rep.reporter);
                                const { date, time } = formatSplitDateTime(rep.createdAt, {
                                    hour12: true,
                                });

                                return (
                                    <tr
                                        key={rep.id}
                                        className="hover:bg-panel-2/40 transition-colors"
                                    >
                                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                                            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-500/12 text-amber-400 border border-amber-500/25">
                                                {REPORT_REASON_LABEL_MAP[rep.reason] ??
                                                    rep.reason}
                                            </span>
                                        </td>

                                        <td className="py-3.5 px-4 align-top max-w-xs">
                                            <p className="text-text-primary line-clamp-2 break-words">
                                                {rep.message?.isDeleted
                                                    ? "[Message deleted]"
                                                    : rep.message?.body || "Attachment"}
                                            </p>
                                            {rep.details && (
                                                <p className="text-[11px] text-text-secondary mt-1 line-clamp-1">
                                                    Note: {rep.details}
                                                </p>
                                            )}
                                        </td>

                                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                                            <span className="font-medium text-text-primary">
                                                {reportedName}
                                            </span>
                                        </td>

                                        <td className="py-3.5 px-4 align-top whitespace-nowrap text-text-secondary">
                                            {reporterName}
                                        </td>

                                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                                            <span
                                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                                    REPORT_STATUS_BADGES[rep.status]
                                                }`}
                                            >
                                                {rep.status}
                                            </span>
                                        </td>

                                        <td className="py-3.5 px-4 align-top whitespace-nowrap text-text-secondary">
                                            <p className="text-text-primary font-medium">
                                                {formatRelativeTime(rep.createdAt)}
                                            </p>
                                            <p className="text-[11px]">
                                                {date} · {time}
                                            </p>
                                        </td>

                                        <td className="py-3.5 px-4 align-top whitespace-nowrap text-right space-x-2">
                                            {rep.status === "PENDING" && (
                                                <button
                                                    type="button"
                                                    onClick={() => setReportToResolve(rep)}
                                                    className="px-2.5 py-1 rounded-md bg-primary-green/15 text-primary-green hover:bg-primary-green/25 border border-primary-green/30 font-semibold cursor-pointer"
                                                >
                                                    Review
                                                </button>
                                            )}
                                            {reportedId && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setUserToModerate({
                                                            id: reportedId,
                                                            name: reportedName,
                                                        })
                                                    }
                                                    className="px-2.5 py-1 rounded-md bg-panel-2 hover:bg-muted text-text-primary border border-border-muted font-medium cursor-pointer"
                                                >
                                                    Moderate User
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </AdminDataTableCard>
            )}

            {/* 2. Channels */}
            {activeTab === "channels" && (
                <div className="bg-panel border border-border-muted rounded-xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-border-muted flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 className="text-sm font-semibold text-text-primary">
                                Community Channels
                            </h2>
                            <p className="text-xs text-text-secondary mt-0.5">
                                Create, reorder, edit, archive, or restore discussion
                                channels.
                            </p>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5">
                                {(
                                    [
                                        {
                                            value: "ALL",
                                            label: `All (${channels.length})`,
                                        },
                                        {
                                            value: "ACTIVE",
                                            label: `Active (${activeChannels.length})`,
                                        },
                                        {
                                            value: "ARCHIVED",
                                            label: `Archived (${archivedChannelsCount})`,
                                        },
                                    ] as const
                                ).map((tab) => (
                                    <button
                                        key={tab.value}
                                        type="button"
                                        onClick={() => setChannelFilter(tab.value)}
                                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                            channelFilter === tab.value
                                                ? "bg-primary-green/15 text-primary-green border-primary-green/40"
                                                : "bg-panel-2 text-text-secondary border-border-muted hover:text-text-primary"
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            <RefreshButton
                                variant="admin"
                                isRefreshing={isChannelsFetching}
                                onClick={() => void refetchChannels()}
                            />
                        </div>
                    </div>

                    {isChannelsLoading ? (
                        <div className="py-12 flex items-center justify-center">
                            <Spinner size="lg" className="text-primary-green" />
                        </div>
                    ) : filteredChannels.length === 0 ? (
                        <div className="py-12 text-center text-xs text-text-secondary">
                            {channelFilter === "ARCHIVED"
                                ? "No archived channels."
                                : channelFilter === "ACTIVE"
                                ? "No active channels."
                                : "No channels configured yet."}
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead className="bg-panel-2 border-b border-border-muted text-[11px] uppercase tracking-wider text-text-secondary">
                                    <tr>
                                        <th className="py-3 px-6">Order</th>
                                        <th className="py-3 px-4">Channel</th>
                                        <th className="py-3 px-4">Slug</th>
                                        <th className="py-3 px-4">Type</th>
                                        <th className="py-3 px-4">Access</th>
                                        <th className="py-3 px-6 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border-muted/60">
                                    {filteredChannels.map((ch) => (
                                        <tr
                                            key={ch.id}
                                            className={`hover:bg-panel-2/40 transition-colors ${
                                                ch.isArchived ? "opacity-75" : ""
                                            }`}
                                        >
                                            <td className="py-3.5 px-6 font-mono text-text-secondary">
                                                #{ch.sortOrder}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <p className="font-semibold text-text-primary">
                                                    {ch.name}
                                                </p>
                                                {ch.description && (
                                                    <p className="text-[11px] text-text-secondary mt-0.5 max-w-md truncate">
                                                        {ch.description}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 font-mono text-text-secondary">
                                                {ch.slug}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className="px-2 py-0.5 rounded bg-panel-2 border border-border-muted font-medium text-text-primary">
                                                    {ch.type}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                {ch.isArchived ? (
                                                    <span className="px-2 py-0.5 rounded bg-red/10 text-red border border-red/25 font-semibold">
                                                        Archived
                                                    </span>
                                                ) : ch.type === "ANNOUNCEMENT" ||
                                                  ch.isReadOnly ? (
                                                    <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/25 font-semibold">
                                                        Read-only
                                                    </span>
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded bg-primary-green/10 text-primary-green border border-primary-green/25 font-semibold">
                                                        Open
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-6 text-right space-x-2 whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setChannelToEdit(ch);
                                                        setIsChannelModalOpen(true);
                                                    }}
                                                    className="px-2.5 py-1 rounded-md bg-panel-2 hover:bg-muted border border-border-muted font-medium text-text-primary cursor-pointer"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setChannelToToggleArchive(ch)
                                                    }
                                                    className={`px-2.5 py-1 rounded-md border font-medium cursor-pointer ${
                                                        ch.isArchived
                                                            ? "bg-primary-green/15 hover:bg-primary-green/25 border-primary-green/30 text-primary-green"
                                                            : "bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/25 text-rose-400"
                                                    }`}
                                                >
                                                    {ch.isArchived ? "Restore" : "Archive"}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* 3. Live Moderation (Pin / Delete / User Mute & Ban) */}
            {activeTab === "moderation" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Channel Messages Inspector */}
                    <div className="lg:col-span-2 bg-panel border border-border-muted rounded-xl overflow-hidden flex flex-col">
                        <div className="px-5 py-3.5 border-b border-border-muted flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <h2 className="text-sm font-semibold text-text-primary">
                                    Channel Feed Moderation
                                </h2>
                                <select
                                    value={activeModerationChannelId}
                                    onChange={(e) => setSelectedChannelId(e.target.value)}
                                    aria-label="Select channel to moderate"
                                    className="bg-panel-2 border border-border-muted rounded-lg px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:border-primary-green cursor-pointer"
                                >
                                    {channels.map((ch) => (
                                        <option key={ch.id} value={ch.id}>
                                            #{ch.name}
                                            {ch.isArchived ? " (Archived)" : ""}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <RefreshButton
                                variant="admin"
                                isRefreshing={isChannelMessagesFetching}
                                onClick={() => void refetchChannelMessages()}
                            />
                        </div>

                        <div className="p-4 space-y-2.5 max-h-[540px] overflow-y-auto custom-scrollbar">
                            {isChannelMessagesLoading ? (
                                <div className="py-12 flex justify-center">
                                    <Spinner size="md" className="text-primary-green" />
                                </div>
                            ) : channelMessages.length === 0 ? (
                                <p className="py-12 text-center text-xs text-text-secondary">
                                    No messages in this channel.
                                </p>
                            ) : (
                                [...channelMessages].reverse().map((msg) => {
                                    const senderName = formatName(msg.sender);
                                    return (
                                        <div
                                            key={msg.id}
                                            className="p-3 rounded-xl bg-panel-2/60 border border-border-muted flex items-start justify-between gap-3 text-xs"
                                        >
                                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                                <UserAvatar
                                                    src={msg.sender?.profileImage}
                                                    firstName={msg.sender?.firstName}
                                                    lastName={msg.sender?.lastName}
                                                    size="sm"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="font-semibold text-text-primary">
                                                            {senderName}
                                                        </span>
                                                        {msg.isPinned && (
                                                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-400">
                                                                Pinned
                                                            </span>
                                                        )}
                                                        <span className="text-[11px] text-text-secondary">
                                                            {formatRelativeTime(msg.createdAt)}
                                                        </span>
                                                    </div>
                                                    <p
                                                        className={`mt-1 break-words ${
                                                            msg.isDeleted
                                                                ? "italic text-text-secondary"
                                                                : "text-text-primary/90"
                                                        }`}
                                                    >
                                                        {msg.isDeleted
                                                            ? "[Message deleted]"
                                                            : msg.body || "Attachment"}
                                                    </p>
                                                </div>
                                            </div>

                                            {!msg.isDeleted && (
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            pinMutation.mutate({
                                                                messageId: msg.id,
                                                                isPinned: !msg.isPinned,
                                                            })
                                                        }
                                                        className="px-2 py-1 rounded bg-panel hover:bg-muted border border-border-muted text-[11px] font-medium text-text-primary cursor-pointer"
                                                    >
                                                        {msg.isPinned ? "Unpin" : "Pin"}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setMessageToDelete(msg)
                                                        }
                                                        className="px-2 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-[11px] font-medium text-rose-400 cursor-pointer"
                                                    >
                                                        Delete
                                                    </button>
                                                    {msg.sender?.id && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setUserToModerate({
                                                                    id: msg.sender.id,
                                                                    name: senderName,
                                                                })
                                                            }
                                                            className="px-2 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-[11px] font-medium text-amber-400 cursor-pointer"
                                                        >
                                                            Mute/Ban
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* User Moderation Lookup */}
                    <div className="bg-panel border border-border-muted rounded-xl overflow-hidden flex flex-col">
                        <div className="px-5 py-3.5 border-b border-border-muted">
                            <h2 className="text-sm font-semibold text-text-primary">
                                Member Moderation
                            </h2>
                            <p className="text-[11px] text-text-secondary mt-0.5">
                                Mute, unmute, ban, or unban any community user.
                            </p>
                        </div>

                        <div className="p-4 space-y-3">
                            <SearchInput
                                variant="admin"
                                inputSize="md"
                                value={userSearchQuery}
                                onChange={setUserSearchQuery}
                                placeholder="Search user name or email..."
                            />

                            <div className="space-y-2 max-h-[450px] overflow-y-auto custom-scrollbar">
                                {isUsersSearching ? (
                                    <div className="py-8 flex justify-center">
                                        <Spinner size="sm" className="text-primary-green" />
                                    </div>
                                ) : (usersSearchData?.users ?? []).length === 0 ? (
                                    <p className="py-6 text-center text-xs text-text-secondary">
                                        No users match your search.
                                    </p>
                                ) : (
                                    (usersSearchData?.users ?? []).map((u) => {
                                        const name = formatName(u);
                                        return (
                                            <div
                                                key={u.id}
                                                className="p-2.5 rounded-lg bg-panel-2/60 border border-border-muted flex items-center justify-between gap-2 text-xs"
                                            >
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <UserAvatar
                                                        src={u.profileImage}
                                                        firstName={u.firstName}
                                                        lastName={u.lastName}
                                                        size="sm"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="font-medium text-text-primary truncate">
                                                            {name}
                                                        </p>
                                                        <p className="text-[11px] text-text-secondary truncate">
                                                            {u.email}
                                                        </p>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setUserToModerate({
                                                            id: u.id,
                                                            name,
                                                        })
                                                    }
                                                    className="px-2.5 py-1 rounded-md bg-panel hover:bg-muted border border-border-muted text-[11px] font-semibold text-text-primary shrink-0 cursor-pointer"
                                                >
                                                    Moderate
                                                </button>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <ChannelFormModal
                isOpen={isChannelModalOpen}
                channel={channelToEdit}
                isSubmitting={
                    createChannelMutation.isPending || updateChannelMutation.isPending
                }
                onClose={() => {
                    setIsChannelModalOpen(false);
                    setChannelToEdit(null);
                }}
                onCreate={async (payload) => {
                    await createChannelMutation.mutateAsync(payload);
                }}
                onUpdate={async (channelId, payload) => {
                    await updateChannelMutation.mutateAsync({ channelId, payload });
                }}
            />

            <ResolveReportModal
                isOpen={Boolean(reportToResolve)}
                report={reportToResolve}
                isSubmitting={resolveReportMutation.isPending}
                onClose={() => setReportToResolve(null)}
                onSubmit={async (reportId, payload) => {
                    await resolveReportMutation.mutateAsync({ reportId, payload });
                }}
            />

            <ModerateUserModal
                isOpen={Boolean(userToModerate)}
                targetUser={userToModerate}
                isSubmitting={moderateUserMutation.isPending}
                onClose={() => setUserToModerate(null)}
                onSubmit={async (userId, payload) => {
                    await moderateUserMutation.mutateAsync({ userId, payload });
                }}
            />

            <ConfirmModal
                isOpen={Boolean(channelToToggleArchive)}
                title={
                    channelToToggleArchive?.isArchived
                        ? "Restore Community Channel"
                        : "Archive Community Channel"
                }
                message={
                    channelToToggleArchive?.isArchived
                        ? `Restore "#${channelToToggleArchive.name}" so community members can access and post in it again?`
                        : `Archive "#${channelToToggleArchive?.name}"? It will be hidden from community members, and you can restore it later from the Archived filter.`
                }
                confirmText={
                    channelToToggleArchive?.isArchived
                        ? "Restore Channel"
                        : "Archive Channel"
                }
                cancelText="Cancel"
                confirmButtonVariant={
                    channelToToggleArchive?.isArchived ? "primary" : "danger"
                }
                onConfirm={() => {
                    if (channelToToggleArchive) {
                        updateChannelMutation.mutate({
                            channelId: channelToToggleArchive.id,
                            payload: {
                                isArchived: !channelToToggleArchive.isArchived,
                            },
                        });
                    }
                }}
                onCancel={() => setChannelToToggleArchive(null)}
            />

            <ConfirmModal
                isOpen={Boolean(messageToDelete)}
                title="Delete Community Message"
                message="Are you sure you want to delete this message from the channel?"
                confirmText="Delete Message"
                cancelText="Cancel"
                confirmButtonVariant="danger"
                onConfirm={() => {
                    if (messageToDelete) {
                        deleteMessageMutation.mutate(messageToDelete.id);
                    }
                }}
                onCancel={() => setMessageToDelete(null)}
            />
        </main>
    );
}
