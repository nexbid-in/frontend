import { useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { RefreshButton, SearchInput } from "@/components/ui";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { useDebouncedValue } from "@/hooks";
import { notificationService, type NotificationSeverity } from "@/features/notifications";
import { formatSplitDateTime } from "@/utils";
import { AdminDataTableCard } from "../components/AdminDataTableCard";
import { BroadcastAnnouncementModal } from "../components/BroadcastAnnouncementModal";

type SeverityFilter = "ALL" | NotificationSeverity;

const SEVERITY_FILTERS: Array<{ value: SeverityFilter; label: string }> = [
    { value: "ALL", label: "All" },
    { value: "INFO", label: "Info" },
    { value: "SUCCESS", label: "Success" },
    { value: "WARNING", label: "Warning" },
    { value: "CRITICAL", label: "Critical" },
];

const SEVERITY_BADGE_CLASSES: Record<NotificationSeverity, string> = {
    INFO: "bg-blue-500/10 text-blue-400 border-blue-500/25",
    SUCCESS: "bg-emerald-500/10 text-emerald-400 border-emerald-500/25",
    WARNING: "bg-amber-500/10 text-amber-400 border-amber-500/25",
    CRITICAL: "bg-rose-500/10 text-rose-400 border-rose-500/25",
};

const PAGE_LIMIT = 10;

export function AdminBroadcastsPage() {
    const [page, setPage] = useState(1);
    const [severityFilter, setSeverityFilter] = useState<SeverityFilter>("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebouncedValue(searchQuery, 300, { flushEmptyString: true });
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
        queryKey: QUERY_KEYS.admin.broadcasts({
            page,
            limit: PAGE_LIMIT,
            severity: severityFilter,
            search: debouncedSearch,
        }),
        queryFn: () =>
            notificationService.getBroadcastHistory({
                page,
                limit: PAGE_LIMIT,
                severity: severityFilter,
                search: debouncedSearch,
            }),
        placeholderData: keepPreviousData,
    });

    const broadcasts = data?.broadcasts ?? [];
    const total = data?.pagination?.total ?? 0;
    const totalPages = Math.max(1, data?.pagination?.totalPages ?? 1);
    const hasActiveFilters = Boolean(debouncedSearch) || severityFilter !== "ALL";

    const handleSeverityChange = (next: SeverityFilter) => {
        setSeverityFilter(next);
        setPage(1);
    };

    const handleSearchChange = (value: string) => {
        setSearchQuery(value);
        setPage(1);
    };

    return (
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h1 className="text-lg font-semibold text-text-primary">
                        System Broadcasts
                    </h1>
                    <p className="text-xs text-text-secondary mt-0.5">
                        Send real-time global announcements and review previously published notices
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <RefreshButton
                        onClick={() => refetch()}
                        isRefreshing={isFetching}
                    />
                    <button
                        type="button"
                        onClick={() => setIsCreateModalOpen(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                        <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M12 5v14M5 12h14" />
                        </svg>
                        <span>New Announcement</span>
                    </button>
                </div>
            </header>

            <AdminDataTableCard
                title="Announcement History"
                subtitle="Global notifications delivered to all active platform users"
                isLoading={isLoading}
                isFetching={isFetching}
                hasData={broadcasts.length > 0}
                errorMessage={
                    isError
                        ? error instanceof Error
                            ? error.message
                            : "Failed to load broadcast history."
                        : null
                }
                onRetry={() => refetch()}
                loadingLabel="Loading broadcast history..."
                emptyTitle={
                    hasActiveFilters
                        ? "No matching announcements found"
                        : "No announcements broadcasted yet"
                }
                emptyDescription={
                    hasActiveFilters
                        ? "Try adjusting your search query or severity filter."
                        : "Create a global announcement to notify all active users in real time."
                }
                emptyActionLabel={hasActiveFilters ? undefined : "Send First Announcement"}
                onEmptyAction={hasActiveFilters ? undefined : () => setIsCreateModalOpen(true)}
                emptyIcon={
                    <svg
                        className="w-6 h-6 text-text-secondary"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M3 11l18-5v12L3 14v-3z" />
                        <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
                    </svg>
                }
                filters={
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="w-full md:max-w-xs">
                            <SearchInput
                                value={searchQuery}
                                onChange={handleSearchChange}
                                placeholder="Search announcements..."
                            />
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                            {SEVERITY_FILTERS.map((filter) => {
                                const isActive = severityFilter === filter.value;
                                return (
                                    <button
                                        key={filter.value}
                                        type="button"
                                        onClick={() => handleSeverityChange(filter.value)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                            isActive
                                                ? "bg-primary-green/15 text-primary-green border-primary-green/40"
                                                : "bg-panel-2 text-text-secondary border-border-muted hover:text-text-primary"
                                        }`}
                                    >
                                        {filter.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                }
                page={page}
                totalPages={totalPages}
                totalItems={total}
                pageSize={PAGE_LIMIT}
                itemCount={broadcasts.length}
                itemLabel="announcements"
                onPageChange={setPage}
                viewportClassName="h-[calc(100vh-370px)] min-h-[260px] custom-scrollbar"
            >
                <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-panel-2">
                        <tr className="border-b border-border-muted text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                            <th className="py-3 px-6">Severity</th>
                            <th className="py-3 px-4">Announcement</th>
                            <th className="py-3 px-4">Audience</th>
                            <th className="py-3 px-6 text-right">Sent At</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-muted/60 text-sm">
                        {broadcasts.map((item) => {
                            const { date, time } = formatSplitDateTime(item.createdAt, {
                                hour12: true,
                            });
                            return (
                                <tr
                                    key={item.id}
                                    className="hover:bg-panel-2/40 transition-colors"
                                >
                                    <td className="py-3 px-6 align-top whitespace-nowrap">
                                        <span
                                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                                SEVERITY_BADGE_CLASSES[item.severity] ??
                                                SEVERITY_BADGE_CLASSES.INFO
                                            }`}
                                        >
                                            {item.severity}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 align-top max-w-xl">
                                        <p className="text-sm font-semibold text-text-primary">
                                            {item.title}
                                        </p>
                                        <p className="text-xs text-text-secondary mt-0.5 leading-relaxed break-words">
                                            {item.message}
                                        </p>
                                    </td>
                                    <td className="py-3 px-4 align-top whitespace-nowrap">
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-panel-2 text-text-secondary border border-border-muted">
                                            All Users
                                        </span>
                                    </td>
                                    <td className="py-3 px-6 align-top text-right whitespace-nowrap">
                                        <p className="text-xs font-medium text-text-primary">
                                            {date}
                                        </p>
                                        <p className="text-[11px] text-text-secondary mt-0.5">
                                            {time}
                                        </p>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </AdminDataTableCard>

            <BroadcastAnnouncementModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
            />
        </main>
    );
}
