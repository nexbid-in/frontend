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
    type AdminCreateChannelRequestDTO,
    type AdminResolveReportRequestDTO,
    type AdminUpdateChannelRequestDTO,
    type AdminUserModerationRequestDTO,
    type CommunityChannelDTO,
    type CommunityModerationStateDTO,
    type CommunityReportDTO,
    type CommunityReportReason,
    type CommunityReportStatus,
} from "@/features/community";
import { adminService, type AdminUserListItemDTO } from "../services/adminService";
import { AdminDataTableCard } from "../components/AdminDataTableCard";
import { ChannelFormModal } from "../components/community/ChannelFormModal";
import {
    ModerateUserModal,
    type ModerateTargetUser,
} from "../components/community/ModerateUserModal";
import { ResolveReportModal } from "../components/community/ResolveReportModal";

type GovernanceTab = "reports" | "channels" | "moderation";
type ChannelAccessFilter = "ALL" | "ACTIVE" | "ARCHIVED";
type ReportStatusFilter = "ALL" | CommunityReportStatus;
type ReportReasonFilter = "ALL" | CommunityReportReason;
type MemberStatusFilter = "all" | "active" | "blocked";

const REPORTS_PAGE_LIMIT = 20;
const MEMBERS_PAGE_LIMIT = 12;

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

function resolveMemberModeration(
    user: AdminUserListItemDTO,
    override?: CommunityModerationStateDTO
): CommunityModerationStateDTO {
    if (override) return override;
    if (user.communityModeration) return user.communityModeration;

    const mutedUntil = user.communityMutedUntil ?? null;
    const isMuteFuture = Boolean(
        mutedUntil && new Date(mutedUntil).getTime() > Date.now()
    );

    return {
        isBanned: Boolean(user.isCommunityBanned || user.communityBannedAt),
        isMuted: Boolean(user.isCommunityMuted || isMuteFuture),
        mutedUntil,
        bannedAt: user.communityBannedAt ?? null,
        reason: user.communityModerationReason ?? null,
    };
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

    // Member Moderation state
    const [usersPage, setUsersPage] = useState(1);
    const [memberStatusFilter, setMemberStatusFilter] =
        useState<MemberStatusFilter>("all");
    const [userToModerate, setUserToModerate] =
        useState<ModerateTargetUser | null>(null);
    const [moderationOverrides, setModerationOverrides] = useState<
        Record<string, CommunityModerationStateDTO>
    >({});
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
        data: usersSearchData,
        isLoading: isUsersLoading,
        isFetching: isUsersFetching,
        error: usersError,
        refetch: refetchUsers,
    } = useQuery({
        queryKey: QUERY_KEYS.admin.users({
            page: usersPage,
            limit: MEMBERS_PAGE_LIMIT,
            search: debouncedUserSearch,
            status: memberStatusFilter,
        }),
        queryFn: () =>
            adminService.getUsers(
                usersPage,
                MEMBERS_PAGE_LIMIT,
                debouncedUserSearch,
                memberStatusFilter
            ),
        enabled: activeTab === "moderation",
        placeholderData: keepPreviousData,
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
            setReportToResolve(null);
            notifySuccess("Report Resolved", "Moderation action has been recorded.");
        },
        onError: (err) => notifyError("Resolution Failed", err, "Could not resolve report."),
    });

    const moderateUserMutation = useMutation({
        mutationFn: ({
            userId,
            payload,
        }: {
            userId: string;
            payload: AdminUserModerationRequestDTO;
        }) => adminCommunityService.moderateUser(userId, payload),
        onSuccess: (result, vars) => {
            setModerationOverrides((prev) => {
                if (result && typeof result === "object" && "isBanned" in result) {
                    return { ...prev, [vars.userId]: result };
                }
                const current = prev[vars.userId] ?? {
                    isBanned: false,
                    isMuted: false,
                };
                if (vars.payload.action === "BAN") {
                    return {
                        ...prev,
                        [vars.userId]: {
                            isBanned: true,
                            isMuted: false,
                            mutedUntil: null,
                            bannedAt: new Date().toISOString(),
                            reason: vars.payload.reason ?? null,
                        },
                    };
                }
                if (vars.payload.action === "UNBAN") {
                    return {
                        ...prev,
                        [vars.userId]: {
                            ...current,
                            isBanned: false,
                            bannedAt: null,
                            reason: null,
                        },
                    };
                }
                if (vars.payload.action === "MUTE") {
                    const mins = Math.max(1, vars.payload.muteDurationMinutes ?? 60);
                    return {
                        ...prev,
                        [vars.userId]: {
                            ...current,
                            isMuted: true,
                            mutedUntil: new Date(
                                Date.now() + mins * 60 * 1000
                            ).toISOString(),
                            reason: vars.payload.reason ?? null,
                        },
                    };
                }
                return {
                    ...prev,
                    [vars.userId]: {
                        ...current,
                        isMuted: false,
                        mutedUntil: null,
                        reason: null,
                    },
                };
            });
            queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.admin.users({
                    page: usersPage,
                    limit: MEMBERS_PAGE_LIMIT,
                    search: debouncedUserSearch,
                    status: memberStatusFilter,
                }),
            });
            queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.admin.communityReportsAll(),
            });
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
    const memberUsers = usersSearchData?.users ?? [];
    const membersTotal = usersSearchData?.pagination?.totalUsers ?? 0;
    const membersTotalPages = Math.max(1, usersSearchData?.pagination?.totalPages ?? 1);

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
                        { id: "moderation", label: "Member Moderation" },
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
                                                    onClick={() => {
                                                        const matchedMember =
                                                            memberUsers.find(
                                                                (u) => u.id === reportedId
                                                            );
                                                        const resolvedModeration =
                                                            moderationOverrides[
                                                                reportedId
                                                            ] ??
                                                            rep.reportedUser
                                                                ?.communityModeration ??
                                                            (matchedMember
                                                                ? resolveMemberModeration(
                                                                      matchedMember
                                                                  )
                                                                : undefined);
                                                        setUserToModerate({
                                                            id: reportedId,
                                                            name: reportedName,
                                                            email:
                                                                rep.reportedUser?.email ??
                                                                matchedMember?.email ??
                                                                undefined,
                                                            profileImage:
                                                                rep.reportedUser
                                                                    ?.profileImage ??
                                                                rep.message?.sender
                                                                    ?.profileImage ??
                                                                matchedMember?.profileImage,
                                                            firstName:
                                                                rep.reportedUser
                                                                    ?.firstName ??
                                                                rep.message?.sender
                                                                    ?.firstName ??
                                                                matchedMember?.firstName,
                                                            lastName:
                                                                rep.reportedUser
                                                                    ?.lastName ??
                                                                rep.message?.sender
                                                                    ?.lastName ??
                                                                matchedMember?.lastName,
                                                            moderation:
                                                                resolvedModeration,
                                                        });
                                                    }}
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

            {/* 3. Member Moderation */}
            {activeTab === "moderation" && (
                <AdminDataTableCard
                    title="Member Moderation"
                    subtitle="Search community members and mute, unmute, ban, or unban their chat access."
                    isLoading={isUsersLoading}
                    isFetching={isUsersFetching}
                    hasData={memberUsers.length > 0}
                    errorMessage={
                        usersError
                            ? usersError instanceof Error
                                ? usersError.message
                                : "Failed to load community members."
                            : null
                    }
                    onRetry={() => void refetchUsers()}
                    loadingLabel="Loading community members..."
                    emptyTitle="No members found"
                    emptyDescription="No community members match the current search or status filter."
                    headerActions={
                        <RefreshButton
                            variant="admin"
                            isRefreshing={isUsersFetching}
                            onClick={() => void refetchUsers()}
                        />
                    }
                    filters={
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {(
                                    [
                                        { value: "all", label: "All Members" },
                                        { value: "active", label: "Active" },
                                        { value: "blocked", label: "Blocked" },
                                    ] as const
                                ).map((f) => (
                                    <button
                                        key={f.value}
                                        type="button"
                                        onClick={() => {
                                            setMemberStatusFilter(f.value);
                                            setUsersPage(1);
                                        }}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                            memberStatusFilter === f.value
                                                ? "bg-primary-green/15 text-primary-green border-primary-green/40"
                                                : "bg-panel-2 text-text-secondary border-border-muted hover:text-text-primary"
                                        }`}
                                    >
                                        {f.label}
                                    </button>
                                ))}
                            </div>

                            <div className="w-full sm:w-72">
                                <SearchInput
                                    variant="admin"
                                    inputSize="md"
                                    value={userSearchQuery}
                                    onChange={(val) => {
                                        setUserSearchQuery(val);
                                        setUsersPage(1);
                                    }}
                                    placeholder="Search by name or email..."
                                />
                            </div>
                        </div>
                    }
                    page={usersPage}
                    totalPages={membersTotalPages}
                    totalItems={membersTotal}
                    pageSize={MEMBERS_PAGE_LIMIT}
                    itemCount={memberUsers.length}
                    itemLabel="members"
                    onPageChange={setUsersPage}
                    viewportClassName="h-[calc(100vh-410px)] min-h-[260px] custom-scrollbar"
                >
                    <table className="w-full text-left border-collapse">
                        <thead className="sticky top-0 z-10 bg-panel-2 border-b border-border-muted">
                            <tr className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                                <th className="py-3 px-4">Member</th>
                                <th className="py-3 px-4">Account Status</th>
                                <th className="py-3 px-4">Community Status</th>
                                <th className="py-3 px-4">Last Active</th>
                                <th className="py-3 px-4">Joined</th>
                                <th className="py-3 px-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="text-xs divide-y divide-border-muted/60">
                            {memberUsers.map((u) => {
                                const name = formatName(u);
                                const commMod = resolveMemberModeration(
                                    u,
                                    moderationOverrides[u.id]
                                );
                                return (
                                    <tr
                                        key={u.id}
                                        className="hover:bg-panel-2/45 transition-colors"
                                    >
                                        <td className="py-3 px-4">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <UserAvatar
                                                    src={u.profileImage}
                                                    firstName={u.firstName}
                                                    lastName={u.lastName}
                                                    size="sm"
                                                />
                                                <div className="min-w-0">
                                                    <p className="font-semibold text-text-primary truncate">
                                                        {name}
                                                    </p>
                                                    <p className="text-[11px] text-text-secondary truncate">
                                                        {u.email}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="py-3 px-4">
                                            <span
                                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                                    u.isBlocked
                                                        ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
                                                        : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                                }`}
                                            >
                                                {u.isBlocked ? "Blocked" : "Active"}
                                            </span>
                                        </td>

                                        <td className="py-3 px-4">
                                            <span
                                                title={
                                                    commMod.reason
                                                        ? `Reason: ${commMod.reason}`
                                                        : undefined
                                                }
                                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                                    commMod.isBanned
                                                        ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
                                                        : commMod.isMuted
                                                        ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                                                        : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                                }`}
                                            >
                                                {commMod.isBanned
                                                    ? "Banned"
                                                    : commMod.isMuted
                                                    ? "Muted"
                                                    : "Active"}
                                            </span>
                                        </td>

                                        <td className="py-3 px-4 text-text-secondary whitespace-nowrap">
                                            {u.lastActiveAt
                                                ? formatSplitDateTime(u.lastActiveAt).date
                                                : "Never"}
                                        </td>

                                        <td className="py-3 px-4 text-text-secondary whitespace-nowrap">
                                            {formatSplitDateTime(u.createdAt).date}
                                        </td>

                                        <td className="py-3 px-4 text-right">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setUserToModerate({
                                                        id: u.id,
                                                        name,
                                                        email: u.email,
                                                        profileImage: u.profileImage,
                                                        firstName: u.firstName,
                                                        lastName: u.lastName,
                                                        moderation: commMod,
                                                    })
                                                }
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-green/12 hover:bg-primary-green/20 border border-primary-green/35 text-xs font-semibold text-primary-green transition-colors cursor-pointer"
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
                                                        d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z"
                                                    />
                                                </svg>
                                                <span>Moderate</span>
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </AdminDataTableCard>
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
        </main>
    );
}
