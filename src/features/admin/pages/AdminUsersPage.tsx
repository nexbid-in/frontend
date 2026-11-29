import { useState } from "react";
import { useDebouncedValue } from "@/hooks";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService, type AdminUserListItemDTO } from "../services/adminService";
import {
    ConfirmModal,
    PaginationBar,
    SearchInput,
    Spinner,
    StatusBadge,
    UserAvatar,
} from "@/components/ui";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { formatShortDate } from "@/utils";

export function AdminUsersPage() {
    const queryClient = useQueryClient();
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebouncedValue(searchQuery, 300, { flushEmptyString: true });
    const [statusFilter, setStatusFilter] = useState("all");
    const [page, setPage] = useState(1);
    const [errorMessage, setErrorMessage] = useState("");
    const [confirmModalState, setConfirmModalState] = useState<{ isOpen: boolean; userId: string; isBlocked: boolean }>({
        isOpen: false,
        userId: "",
        isBlocked: false,
    });
    const limit = 6;



    const {
        data,
        isLoading: loading,
        error: queryError,
    } = useQuery({
        queryKey: QUERY_KEYS.admin.users({
            page,
            limit,
            search: debouncedSearch,
            status: statusFilter,
        }),
        queryFn: () => adminService.getUsers(page, limit, debouncedSearch, statusFilter),
    });

    const users = data?.users ?? [];
    const totalPages = data?.pagination?.totalPages ?? 1;
    const totalUsers = data?.pagination?.totalUsers ?? 0;
    const error = errorMessage || (queryError instanceof Error ? queryError.message : "");

    const toggleStatusMutation = useMutation({
        mutationFn: (userId: string) => adminService.updateUserStatus(userId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.all });
        },
        onError: (err: unknown) => {
            setErrorMessage(err instanceof Error ? err.message : "Failed to update user status");
        },
    });

    const openConfirmModal = (user: AdminUserListItemDTO) => {
        setConfirmModalState({ isOpen: true, userId: user.id, isBlocked: user.isBlocked });
    };

    const confirmUpdateStatus = () => {
        const { userId } = confirmModalState;
        setConfirmModalState({ isOpen: false, userId: "", isBlocked: false });
        if (userId) {
            handleUpdateStatus(userId);
        }
    };

    const cancelConfirmModal = () => {
        setConfirmModalState({ isOpen: false, userId: "", isBlocked: false });
    };

    const handleUpdateStatus = (userId: string) => {
        setErrorMessage("");
        toggleStatusMutation.mutate(userId);
    };


    const getStatusBadge = (isBlocked: boolean) => {
        return (
            <StatusBadge
                status={isBlocked ? "BLOCKED" : "ACTIVE"}
                label={isBlocked ? "Blocked" : "Active"}
                variant="admin"
                showDot={false}
                className="justify-center w-20 py-1 rounded-lg text-xs font-medium"
            />
        );
    };

    const formatLastActive = (dateValue: string | Date | null) => {
        if (!dateValue) return "Never";
        const date = new Date(dateValue);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        
        if (diffMs < 0) return "Just now";

        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const diffWeeks = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 7));

        if (diffMins < 1) return "Just now";
        if (diffMins < 60) return `${diffMins} min ago`;
        if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
        if (diffWeeks <= 4) return `${diffWeeks} week${diffWeeks > 1 ? 's' : ''} ago`;
        
        return formatShortDate(dateValue, "Never");
    };

    return (
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            <section className="rounded-xl border border-border-muted bg-card overflow-hidden">
                <div className="p-5 border-b border-border-muted space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h2 className="text-sm font-semibold text-text-primary">User Management</h2>
                            <p className="text-xs text-text-secondary mt-0.5">
                                Manage and monitor all registered users on the platform.
                            </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs sm:text-sm text-text-secondary font-medium self-start sm:self-auto">
                            <svg className="w-4 h-4 text-green shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                            </svg>
                            <span>
                                <strong className="font-semibold text-text-primary">{totalUsers}</strong> Total Users
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                        <SearchInput
                            variant="admin"
                            inputSize="md"
                            value={searchQuery}
                            onChange={(value) => {
                                setSearchQuery(value);
                                setPage(1);
                            }}
                            placeholder="Search by name, email, or user ID..."
                            containerClassName="sm:col-span-2"
                            className="focus:border-green"
                        />

                        <div>
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    setPage(1);
                                }}
                                className="w-full bg-panel-2 border border-border-muted rounded-lg px-3 py-2 text-xs text-text-secondary focus:outline-none focus:border-green transition-colors"
                            >
                                <option value="all">All Statuses</option>
                                <option value="active">Active</option>
                                <option value="blocked">Blocked</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto min-h-[300px] relative">
                    {loading && (
                        <div className="absolute inset-0 z-10 flex items-center justify-center bg-card/60 transition-all duration-200">
                            <Spinner variant="ring" size="lg" />
                        </div>
                    )}

                    {error ? (
                        <div className="flex items-center justify-center h-48 text-red text-sm">{error}</div>
                    ) : users.length === 0 && !loading ? (
                        <div className="flex items-center justify-center h-48 text-text-secondary text-sm">No users found.</div>
                    ) : (
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-border-muted bg-panel-2/50 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                                    <th className="py-3 px-5">User</th>
                                    <th className="py-3 px-5">Email</th>
                                    <th className="py-3 px-5">Status</th>
                                    <th className="py-3 px-5">Account Created</th>
                                    <th className="py-3 px-5">Last Active</th>
                                    <th className="py-3 px-5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="text-sm">
                                {users.map((user) => (
                                    <tr key={user.id} className="border-b border-border-muted last:border-0 hover:bg-panel-2/40 transition-colors">
                                        <td className="py-3 px-5">
                                            <div className="flex items-center gap-3">
                                                <UserAvatar
                                                    src={user.profileImage}
                                                    firstName={user.firstName}
                                                    lastName={user.lastName}
                                                />
                                                <div>
                                                    <p className="font-medium text-text-primary">{user.firstName} {user.lastName}</p>
                                                    <p className="text-xs font-mono text-text-secondary">
                                                        ID: {user.id}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3 px-5 text-sm text-text-secondary">
                                            <div className="flex items-center gap-2">
                                                <svg className="w-4 h-4 text-text-secondary/70 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                </svg>
                                                <span className="truncate">{user.email}</span>
                                            </div>
                                        </td>
                                        <td className="py-3 px-5">{getStatusBadge(user.isBlocked)}</td>
                                        <td className="py-3 px-5 text-xs text-text-secondary">{formatShortDate(user.createdAt, "Never")}</td>
                                        <td className="py-3 px-5 text-xs text-text-secondary">{formatLastActive(user.lastActiveAt)}</td>
                                        <td className="py-3 px-5 text-right">
                                            <button
                                                type="button"
                                                onClick={() => openConfirmModal(user)}
                                                className={`inline-flex justify-center items-center w-20 py-1 rounded-lg text-xs font-medium bg-panel-2 border border-border-muted transition-colors cursor-pointer ${
                                                    user.isBlocked 
                                                        ? "text-green hover:border-green/50 hover:bg-green/5" 
                                                        : "text-red hover:border-red/50 hover:bg-red/5"
                                                }`}
                                            >
                                                {user.isBlocked ? "Unblock" : "Block"}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                <PaginationBar
                    variant="admin"
                    page={page}
                    totalPages={totalPages}
                    onPageChange={setPage}
                    totalItems={totalUsers}
                    pageSize={limit}
                    itemCount={users.length}
                    itemLabel="users"
                />
            </section>

            <ConfirmModal
                isOpen={confirmModalState.isOpen}
                title="Confirm Action"
                message={
                    <>
                        Are you sure you want to <span className="font-semibold text-text-primary">{confirmModalState.isBlocked ? "unblock" : "block"}</span> this user?
                    </>
                }
                confirmText={confirmModalState.isBlocked ? "Unblock User" : "Block User"}
                confirmButtonVariant={confirmModalState.isBlocked ? "success" : "danger"}
                onConfirm={confirmUpdateStatus}
                onCancel={cancelConfirmModal}
            />
        </main>
    );
}
