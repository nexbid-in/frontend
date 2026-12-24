import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDebouncedValue } from "@/hooks";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";
import { ConfirmModal, RefreshButton, SearchInput } from "@/components/ui";
import { DateRangePicker, FilterSelect, type FilterSelectOption } from "@/features/trading";
import { formatINR } from "@/utils";
import {
    useAdminFundsMetricsQuery,
    useAdminFundsPaymentsQuery,
    useAdminFundsWalletsQuery,
    useReconcilePaymentMutation,
    useUpdateWalletStatusMutation,
} from "../hooks/useAdminFunds";
import { AdminDataTableCard } from "../components/AdminDataTableCard";
import { AdminFundsCurrencyRatePanel } from "../components/AdminFundsCurrencyRatePanel";
import { AdminFundsMetricsCards } from "../components/AdminFundsMetricsCards";
import { AdminFundsPaymentRow } from "../components/AdminFundsPaymentRow";
import { AdminFundsPaymentDetailsDrawer } from "../components/AdminFundsPaymentDetailsDrawer";
import { AdminFundsWalletRow } from "../components/AdminFundsWalletRow";
import type {
    AdminFundsTab,
    AdminPaymentFilterStatus,
    AdminPaymentListItemDTO,
    AdminPaymentsQueryDTO,
    AdminWalletFilterStatus,
    AdminWalletListItemDTO,
    AdminWalletsQueryDTO,
} from "../types";

const PAYMENT_STATUS_OPTIONS: readonly FilterSelectOption<AdminPaymentFilterStatus>[] = [
    { value: "ALL", label: "All Statuses" },
    { value: "PENDING", label: "Pending" },
    { value: "SUCCESS", label: "Success" },
    { value: "FAILED", label: "Failed" },
];

const WALLET_STATUS_OPTIONS: readonly FilterSelectOption<AdminWalletFilterStatus>[] = [
    { value: "ALL", label: "All Wallets" },
    { value: "ACTIVE", label: "Active" },
    { value: "FROZEN", label: "Frozen" },
    { value: "SUSPENDED", label: "Suspended" },
];

export function AdminFundsPage() {
    const dispatch = useAppDispatch();
    const [searchParams, setSearchParams] = useSearchParams();

    const tabParam = searchParams.get("tab")?.toLowerCase();
    const activeTab: AdminFundsTab =
        tabParam === "wallets"
            ? "WALLETS"
            : tabParam === "currency-rate"
            ? "CURRENCY_RATE"
            : "PAYMENTS";

    const setActiveTab = (tab: AdminFundsTab) => {
        const nextParams = new URLSearchParams(searchParams);
        if (tab === "WALLETS") {
            nextParams.set("tab", "wallets");
        } else if (tab === "CURRENCY_RATE") {
            nextParams.set("tab", "currency-rate");
        } else {
            nextParams.delete("tab");
        }
        setSearchParams(nextParams, { replace: true });
    };

    const limit = 20;

    // Payments state
    const [paymentSearch, setPaymentSearch] = useState("");
    const debouncedPaymentSearch = useDebouncedValue(paymentSearch, 300, {
        flushEmptyString: true,
    });
    const [paymentStatusFilter, setPaymentStatusFilter] =
        useState<AdminPaymentFilterStatus>("ALL");
    const [paymentDateRange, setPaymentDateRange] = useState<{
        startDate: string;
        endDate: string;
    }>({ startDate: "", endDate: "" });
    const [paymentsPage, setPaymentsPage] = useState(1);

    const [inspectedPayment, setInspectedPayment] = useState<AdminPaymentListItemDTO | null>(null);
    const [reconcilingOrderId, setReconcilingOrderId] = useState<string | null>(null);

    // Wallets state
    const [walletSearch, setWalletSearch] = useState("");
    const debouncedWalletSearch = useDebouncedValue(walletSearch, 300, {
        flushEmptyString: true,
    });
    const [walletStatusFilter, setWalletStatusFilter] = useState<AdminWalletFilterStatus>("ALL");
    const [walletsPage, setWalletsPage] = useState(1);
    const [walletConfirmTarget, setWalletConfirmTarget] = useState<{
        wallet: AdminWalletListItemDTO;
        nextStatus: "ACTIVE" | "FROZEN";
    } | null>(null);

    const paymentsQueryParams: AdminPaymentsQueryDTO = {
        page: paymentsPage,
        limit,
        search: debouncedPaymentSearch || undefined,
        status: paymentStatusFilter !== "ALL" ? paymentStatusFilter : undefined,
        startDate: paymentDateRange.startDate || undefined,
        endDate: paymentDateRange.endDate || undefined,
    };

    const walletsQueryParams: AdminWalletsQueryDTO = {
        page: walletsPage,
        limit,
        search: debouncedWalletSearch || undefined,
        status: walletStatusFilter !== "ALL" ? walletStatusFilter : undefined,
    };

    const {
        data: metricsData,
        isLoading: isMetricsLoading,
        refetch: refetchMetrics,
    } = useAdminFundsMetricsQuery();

    const {
        data: paymentsData,
        isLoading: isPaymentsLoading,
        isFetching: isPaymentsFetching,
        error: paymentsError,
        refetch: refetchPayments,
    } = useAdminFundsPaymentsQuery(paymentsQueryParams);

    const {
        data: walletsData,
        isLoading: isWalletsLoading,
        isFetching: isWalletsFetching,
        error: walletsError,
        refetch: refetchWallets,
    } = useAdminFundsWalletsQuery(walletsQueryParams);

    const reconcileMutation = useReconcilePaymentMutation();
    const updateWalletStatusMutation = useUpdateWalletStatusMutation();

    const payments = paymentsData?.payments ?? [];
    const paymentsPagination = paymentsData?.pagination;
    const totalPayments =
        paymentsPagination?.totalPayments ?? paymentsPagination?.total ?? payments.length;
    const totalPaymentPages = paymentsPagination?.totalPages ?? 1;

    const wallets = walletsData?.wallets ?? [];
    const walletsPagination = walletsData?.pagination;
    const totalWallets =
        walletsPagination?.totalWallets ?? walletsPagination?.total ?? wallets.length;
    const totalWalletPages = walletsPagination?.totalPages ?? 1;

    const handleResetPaymentFilters = () => {
        setPaymentSearch("");
        setPaymentStatusFilter("ALL");
        setPaymentDateRange({ startDate: "", endDate: "" });
        setPaymentsPage(1);
    };

    const handleResetWalletFilters = () => {
        setWalletSearch("");
        setWalletStatusFilter("ALL");
        setWalletsPage(1);
    };

    const hasActivePaymentFilters = Boolean(
        paymentSearch ||
            debouncedPaymentSearch ||
            paymentStatusFilter !== "ALL" ||
            paymentDateRange.startDate ||
            paymentDateRange.endDate
    );

    const hasActiveWalletFilters = Boolean(
        walletSearch || debouncedWalletSearch || walletStatusFilter !== "ALL"
    );

    const handleReconcilePayment = async (payment: AdminPaymentListItemDTO) => {
        if (reconcilingOrderId) return;
        setReconcilingOrderId(payment.orderId);

        try {
            const result = await reconcileMutation.mutateAsync(payment.orderId);
            const toastType =
                result.outcome === "RECONCILED_SUCCESS" || result.outcome === "ALREADY_SETTLED"
                    ? "success"
                    : result.outcome === "MARKED_FAILED"
                    ? "error"
                    : "info";

            dispatch(
                showToast({
                    title:
                        result.outcome === "RECONCILED_SUCCESS"
                            ? "Payment Reconciled"
                            : result.outcome === "MARKED_FAILED"
                            ? "Payment Marked Failed"
                            : result.outcome === "ALREADY_SETTLED"
                            ? "Already Settled"
                            : "Still Pending",
                    message: result.message,
                    type: toastType,
                    duration: 6000,
                })
            );

            if (inspectedPayment?.id === payment.id) {
                setInspectedPayment((prev) =>
                    prev
                        ? {
                              ...prev,
                              status: result.status,
                              paymentId: result.paymentId ?? prev.paymentId,
                              auditRemark:
                                  result.outcome === "RECONCILED_SUCCESS"
                                      ? "Credited to Margin (Admin Reconciled)"
                                      : result.outcome === "MARKED_FAILED"
                                      ? "Gateway reported payment failure"
                                      : result.outcome === "ALREADY_SETTLED"
                                      ? "Credited to Margin"
                                      : prev.auditRemark,
                              updatedAt: new Date().toISOString(),
                          }
                        : null
                );
            }
        } catch (err) {
            dispatch(
                showToast({
                    title: "Reconciliation Failed",
                    message:
                        err instanceof Error
                            ? err.message
                            : "Unable to reconcile payment with gateway.",
                    type: "error",
                    duration: 6000,
                })
            );
        } finally {
            setReconcilingOrderId(null);
        }
    };

    const handleConfirmWalletStatus = async () => {
        if (!walletConfirmTarget || updateWalletStatusMutation.isPending) return;
        const { wallet, nextStatus } = walletConfirmTarget;
        const fullName = `${wallet.user.firstName} ${wallet.user.lastName}`.trim() || wallet.user.email;

        try {
            await updateWalletStatusMutation.mutateAsync({
                userId: wallet.userId,
                status: nextStatus,
            });
            setWalletConfirmTarget(null);
            dispatch(
                showToast({
                    title: nextStatus === "FROZEN" ? "Wallet Frozen" : "Wallet Unfrozen",
                    message:
                        nextStatus === "FROZEN"
                            ? `${fullName}'s wallet has been frozen.`
                            : `${fullName}'s wallet is now active.`,
                    type: "success",
                    duration: 5000,
                })
            );
        } catch (err) {
            dispatch(
                showToast({
                    title: "Wallet Update Failed",
                    message:
                        err instanceof Error
                            ? err.message
                            : "Failed to update user wallet status.",
                    type: "error",
                    duration: 6000,
                })
            );
        }
    };

    const isRefreshing =
        activeTab === "PAYMENTS" ? isPaymentsFetching : isWalletsFetching;

    return (
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            <AdminFundsMetricsCards metrics={metricsData} isLoading={isMetricsLoading} />

            <div className="flex items-center justify-between gap-3 flex-wrap">
                <div
                    role="tablist"
                    aria-label="Admin Funds Sections"
                    className="inline-flex items-center p-1 rounded-lg bg-panel-2 border border-border-muted"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "PAYMENTS"}
                        onClick={() => setActiveTab("PAYMENTS")}
                        className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                            activeTab === "PAYMENTS"
                                ? "bg-primary-green text-white shadow-sm"
                                : "text-text-secondary hover:text-text-primary"
                        }`}
                    >
                        Top-Up Revenue Ledger
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "WALLETS"}
                        onClick={() => setActiveTab("WALLETS")}
                        className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                            activeTab === "WALLETS"
                                ? "bg-primary-green text-white shadow-sm"
                                : "text-text-secondary hover:text-text-primary"
                        }`}
                    >
                        User Wallets
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "CURRENCY_RATE"}
                        onClick={() => setActiveTab("CURRENCY_RATE")}
                        className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                            activeTab === "CURRENCY_RATE"
                                ? "bg-primary-green text-white shadow-sm"
                                : "text-text-secondary hover:text-text-primary"
                        }`}
                    >
                        Currency Rate
                    </button>
                </div>
            </div>

            {activeTab === "PAYMENTS" ? (
                <AdminDataTableCard
                        title="Top-Up Revenue Ledger"
                        subtitle="Real-money Razorpay deposits, virtual credits issued, and pending reconciliation."
                        isFetching={isPaymentsFetching}
                        isLoading={isPaymentsLoading}
                        hasData={payments.length > 0}
                        errorMessage={
                            paymentsError
                                ? paymentsError instanceof Error
                                    ? paymentsError.message
                                    : "Failed to load top-up payments"
                                : null
                        }
                        onRetry={() => refetchPayments()}
                        loadingLabel="Loading top-up payments..."
                        emptyIcon={
                            <svg
                                className="w-8 h-8 opacity-40 text-text-secondary"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="1.5"
                                    d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
                                />
                            </svg>
                        }
                        emptyTitle="No top-up payments found"
                        emptyDescription="Try adjusting your status filter, date range, or search query."
                        emptyActionLabel={hasActivePaymentFilters ? "Reset Filters" : undefined}
                        onEmptyAction={
                            hasActivePaymentFilters ? handleResetPaymentFilters : undefined
                        }
                        page={paymentsPage}
                        totalPages={totalPaymentPages}
                        totalItems={totalPayments}
                        pageSize={limit}
                        itemCount={payments.length}
                        itemLabel="payments"
                        onPageChange={setPaymentsPage}
                        headerActions={
                            <>
                                <RefreshButton
                                    variant="admin"
                                    isRefreshing={isRefreshing}
                                    onClick={() => {
                                        void refetchPayments();
                                        void refetchMetrics();
                                    }}
                                    disabled={false}
                                    label="Refresh"
                                    title="Refresh top-up ledger"
                                />
                                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-panel-2 border border-border-muted text-xs text-text-secondary font-medium">
                                    <strong className="font-mono font-semibold text-emerald-400">
                                        ₹{formatINR(paymentsData?.summary?.totalRevenue ?? 0)}
                                    </strong>{" "}
                                    Revenue
                                </div>
                                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-panel-2 border border-border-muted text-xs text-text-secondary font-medium">
                                    <strong className="font-semibold text-text-primary">
                                        {totalPayments}
                                    </strong>{" "}
                                    Total Payments
                                </div>
                            </>
                        }
                        filters={
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                                <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 flex-wrap">
                                    <SearchInput
                                        variant="admin"
                                        inputSize="md"
                                        value={paymentSearch}
                                        onChange={(val) => {
                                            setPaymentSearch(val);
                                            setPaymentsPage(1);
                                        }}
                                        placeholder="Search Ref ID, order ID, payment ID, user..."
                                        containerClassName="w-full sm:w-80"
                                    />

                                    <div className="w-full sm:w-40">
                                        <FilterSelect<AdminPaymentFilterStatus>
                                            ariaLabel="Payment Status"
                                            value={paymentStatusFilter}
                                            options={PAYMENT_STATUS_OPTIONS}
                                            onChange={(status) => {
                                                setPaymentStatusFilter(status);
                                                setPaymentsPage(1);
                                            }}
                                        />
                                    </div>

                                    <DateRangePicker
                                        fromDate={paymentDateRange.startDate}
                                        toDate={paymentDateRange.endDate}
                                        onChange={(startDate, endDate) => {
                                            setPaymentDateRange({ startDate, endDate });
                                            setPaymentsPage(1);
                                        }}
                                        showLabel={false}
                                        className="w-full sm:w-60 relative"
                                        placeholder="All dates"
                                    />
                                </div>

                                {hasActivePaymentFilters && (
                                    <button
                                        type="button"
                                        onClick={handleResetPaymentFilters}
                                        className="text-xs text-text-secondary hover:text-primary-green transition-colors flex items-center gap-1 self-start sm:self-auto cursor-pointer"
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
                        }
                    >
                        <table className="w-full text-left border-collapse">
                            <thead className="sticky top-0 z-10 bg-panel-2 border-b border-border-muted shadow-xs">
                                <tr className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                                    <th className="py-3 px-4 bg-panel-2">Ref &amp; Time</th>
                                    <th className="py-3 px-4 bg-panel-2">User</th>
                                    <th className="py-3 px-4 text-right bg-panel-2">Real Paid (₹)</th>
                                    <th className="py-3 px-4 text-right bg-panel-2">
                                        Virtual Credited
                                    </th>
                                    <th className="py-3 px-4 bg-panel-2">Gateway IDs</th>
                                    <th className="py-3 px-4 bg-panel-2">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-muted/60 text-xs">
                                {payments.map((payment) => (
                                    <AdminFundsPaymentRow
                                        key={payment.id}
                                        payment={payment}
                                        onInspect={setInspectedPayment}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </AdminDataTableCard>
            ) : activeTab === "WALLETS" ? (
                <AdminDataTableCard
                    title="User Wallets"
                    subtitle="Monitor user margin balances, lifetime deposits, and freeze or unfreeze wallets."
                    isFetching={isWalletsFetching}
                    isLoading={isWalletsLoading}
                    hasData={wallets.length > 0}
                    errorMessage={
                        walletsError
                            ? walletsError instanceof Error
                                ? walletsError.message
                                : "Failed to load user wallets"
                            : null
                    }
                    onRetry={() => refetchWallets()}
                    loadingLabel="Loading user wallets..."
                    emptyIcon={
                        <svg
                            className="w-8 h-8 opacity-40 text-text-secondary"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="1.5"
                                d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                            />
                        </svg>
                    }
                    emptyTitle="No user wallets found"
                    emptyDescription="Try adjusting your wallet status filter or search query."
                    emptyActionLabel={hasActiveWalletFilters ? "Reset Filters" : undefined}
                    onEmptyAction={hasActiveWalletFilters ? handleResetWalletFilters : undefined}
                    page={walletsPage}
                    totalPages={totalWalletPages}
                    totalItems={totalWallets}
                    pageSize={limit}
                    itemCount={wallets.length}
                    itemLabel="wallets"
                    onPageChange={setWalletsPage}
                    headerActions={
                        <>
                            <RefreshButton
                                variant="admin"
                                isRefreshing={isRefreshing}
                                onClick={() => {
                                    void refetchWallets();
                                    void refetchMetrics();
                                }}
                                disabled={false}
                                label="Refresh"
                                title="Refresh user wallets"
                            />
                            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-panel-2 border border-border-muted text-xs text-text-secondary font-medium">
                                <strong className="font-semibold text-text-primary">
                                    {totalWallets}
                                </strong>{" "}
                                Total Wallets
                            </div>
                        </>
                    }
                    filters={
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
                                <SearchInput
                                    variant="admin"
                                    inputSize="md"
                                    value={walletSearch}
                                    onChange={(val) => {
                                        setWalletSearch(val);
                                        setWalletsPage(1);
                                    }}
                                    placeholder="Search user name, email, or ID..."
                                    containerClassName="w-full sm:w-80"
                                />

                                <div className="w-full sm:w-44">
                                    <FilterSelect<AdminWalletFilterStatus>
                                        ariaLabel="Wallet Status"
                                        value={walletStatusFilter}
                                        options={WALLET_STATUS_OPTIONS}
                                        onChange={(status) => {
                                            setWalletStatusFilter(status);
                                            setWalletsPage(1);
                                        }}
                                    />
                                </div>
                            </div>

                            {hasActiveWalletFilters && (
                                <button
                                    type="button"
                                    onClick={handleResetWalletFilters}
                                    className="text-xs text-text-secondary hover:text-primary-green transition-colors flex items-center gap-1 self-start sm:self-auto cursor-pointer"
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
                    }
                >
                    <table className="w-full text-left border-collapse">
                        <thead className="sticky top-0 z-10 bg-panel-2 border-b border-border-muted shadow-xs">
                            <tr className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                                <th className="py-3 px-4 bg-panel-2">User</th>
                                <th className="py-3 px-4 text-right bg-panel-2">
                                    Available Margin
                                </th>
                                <th className="py-3 px-4 text-right bg-panel-2">Locked Margin</th>
                                <th className="py-3 px-4 text-right bg-panel-2">
                                    Total Real Spent (₹)
                                </th>
                                <th className="py-3 px-4 text-right bg-panel-2">
                                    Total Virtual Bought
                                </th>
                                <th className="py-3 px-4 bg-panel-2">Status</th>
                                <th className="py-3 px-4 text-right bg-panel-2">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-muted/60 text-xs">
                            {wallets.map((wallet) => (
                                <AdminFundsWalletRow
                                    key={wallet.id}
                                    wallet={wallet}
                                    onRequestStatusToggle={(target, nextStatus) =>
                                        setWalletConfirmTarget({ wallet: target, nextStatus })
                                    }
                                />
                            ))}
                        </tbody>
                    </table>
                </AdminDataTableCard>
            ) : (
                <AdminFundsCurrencyRatePanel />
            )}

            <AdminFundsPaymentDetailsDrawer
                payment={
                    inspectedPayment
                        ? payments.find((p) => p.id === inspectedPayment.id) ?? inspectedPayment
                        : null
                }
                isReconciling={
                    inspectedPayment !== null &&
                    reconcilingOrderId === inspectedPayment.orderId
                }
                onReconcile={(target) => void handleReconcilePayment(target)}
                onClose={() => setInspectedPayment(null)}
            />

            <ConfirmModal
                isOpen={walletConfirmTarget !== null}
                title={
                    walletConfirmTarget?.nextStatus === "FROZEN"
                        ? "Freeze User Wallet"
                        : "Unfreeze User Wallet"
                }
                message={
                    walletConfirmTarget ? (
                        <p>
                            Are you sure you want to{" "}
                            <strong className="text-dash-text">
                                {walletConfirmTarget.nextStatus === "FROZEN"
                                    ? "freeze"
                                    : "unfreeze"}
                            </strong>{" "}
                            the wallet for{" "}
                            <strong className="text-dash-text">
                                {`${walletConfirmTarget.wallet.user.firstName} ${walletConfirmTarget.wallet.user.lastName}`.trim() ||
                                    walletConfirmTarget.wallet.user.email}
                            </strong>
                            ?
                        </p>
                    ) : (
                        ""
                    )
                }
                confirmText={
                    updateWalletStatusMutation.isPending
                        ? "Updating..."
                        : walletConfirmTarget?.nextStatus === "FROZEN"
                        ? "Yes, Freeze Wallet"
                        : "Yes, Unfreeze Wallet"
                }
                confirmButtonVariant={
                    walletConfirmTarget?.nextStatus === "FROZEN" ? "danger" : "primary"
                }
                onConfirm={() => void handleConfirmWalletStatus()}
                onCancel={() => {
                    if (!updateWalletStatusMutation.isPending) {
                        setWalletConfirmTarget(null);
                    }
                }}
            />
        </main>
    );
}
