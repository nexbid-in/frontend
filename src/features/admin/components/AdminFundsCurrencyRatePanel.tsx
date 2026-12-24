import { useState, type FC, type FormEvent } from "react";
import { RefreshButton, Spinner } from "@/components/ui";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";
import { formatINR, formatSplitDateTime } from "@/utils";
import {
    useAdminFundsCurrencyRateQuery,
    useUpdateCurrencyRateMutation,
} from "../hooks/useAdminFunds";
import { AdminDataTableCard } from "./AdminDataTableCard";
import type { AdminCurrencyRateActorDTO } from "../types";

const PAGE_LIMIT = 20;
const RATE_DECIMAL_PATTERN = /^\d+(?:\.\d{1,2})?$/;

function formatActorName(actor: AdminCurrencyRateActorDTO | null): string {
    if (!actor) return "System";
    const fullName = `${actor.firstName} ${actor.lastName}`.trim();
    return fullName || actor.email;
}

function formatRateValue(rate: number): string {
    return Number.isInteger(rate) ? rate.toString() : rate.toFixed(2);
}

function extractApiErrorMessage(error: unknown, fallback: string): string {
    if (error && typeof error === "object") {
        const resp = (error as { response?: { data?: { message?: string } } }).response;
        if (resp?.data?.message) {
            return resp.data.message;
        }
    }
    if (error instanceof Error && error.message) {
        return error.message;
    }
    return fallback;
}

export const AdminFundsCurrencyRatePanel: FC = () => {
    const dispatch = useAppDispatch();
    const [page, setPage] = useState(1);
    const [draftRate, setDraftRate] = useState<string | null>(null);
    const [reason, setReason] = useState("");

    const {
        data,
        isLoading,
        isFetching,
        error,
        refetch,
    } = useAdminFundsCurrencyRateQuery(page, PAGE_LIMIT);

    const updateRateMutation = useUpdateCurrencyRateMutation();

    const currentRate = data?.currentRate;
    const defaultRate = data?.defaultRate;
    const rateInput = draftRate ?? (currentRate !== undefined ? String(currentRate) : "");
    const trimmedRateInput = rateInput.trim();

    const parsedRate = Number(trimmedRateInput);
    const hasValidFormat =
        trimmedRateInput.length > 0 &&
        RATE_DECIMAL_PATTERN.test(trimmedRateInput) &&
        Number.isFinite(parsedRate);
    const isInBounds = hasValidFormat && parsedRate >= 1 && parsedRate <= 10000;
    const isDifferent =
        isInBounds && currentRate !== undefined && parsedRate !== currentRate;
    const canSubmit =
        Boolean(data) && isInBounds && isDifferent && !updateRateMutation.isPending;

    let rateValidationHint: string | null = null;
    if (draftRate !== null && trimmedRateInput.length > 0) {
        if (!hasValidFormat) {
            rateValidationHint = "Enter a number with up to 2 decimal places.";
        } else if (!isInBounds) {
            rateValidationHint = "Rate must be between 1 and 10,000.";
        } else if (!isDifferent) {
            rateValidationHint = "New rate must differ from the active rate.";
        }
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!canSubmit) return;

        const trimmedReason = reason.trim();
        try {
            const res = await updateRateMutation.mutateAsync({
                rate: parsedRate,
                ...(trimmedReason ? { reason: trimmedReason } : {}),
            });
            setDraftRate(null);
            setReason("");
            setPage(1);
            dispatch(
                showToast({
                    type: "success",
                    title: "Exchange Rate Updated",
                    message: `1 INR = ${formatRateValue(res.currentRate)} Virtual Credits is now active.`,
                })
            );
        } catch (err) {
            dispatch(
                showToast({
                    type: "error",
                    title: "Rate Update Failed",
                    message: extractApiErrorMessage(err, "Failed to update exchange rate."),
                })
            );
        }
    };

    const history = data?.history ?? [];
    const pagination = data?.pagination;
    const totalHistory = pagination?.total ?? history.length;
    const totalPages = pagination?.totalPages ?? 1;

    const lastUpdatedSplit = data?.updatedAt
        ? formatSplitDateTime(data.updatedAt, { hour12: true, includeYear: true })
        : null;

    return (
        <div className="space-y-6">
            {/* Current Rate & Inline Update Card */}
            <section className="rounded-xl border border-border-muted bg-card p-5 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-border-muted pb-4">
                    <div className="space-y-1.5">
                        <h2 className="text-base font-semibold text-text-primary tracking-tight">
                            Virtual Currency Exchange Rate
                        </h2>
                        <p className="text-xs text-text-secondary">
                            Controls how many Virtual Credits users receive per 1 INR deposited.
                        </p>
                    </div>

                    <RefreshButton
                        variant="admin"
                        isRefreshing={isFetching}
                        onClick={() => void refetch()}
                        label="Refresh"
                    />
                </div>

                {isLoading && !data ? (
                    <div className="py-8 flex items-center justify-center gap-2 text-xs text-text-secondary">
                        <Spinner size="md" />
                        <span>Loading exchange rate configuration...</span>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        {/* Active Rate Summary */}
                        <div className="lg:col-span-5 rounded-xl border border-border-muted bg-panel-2/40 p-4 space-y-3">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                                Active Conversion Rate
                            </div>
                            <div className="text-xl font-bold text-text-primary font-mono tracking-tight">
                                1 INR ={" "}
                                <span className="text-primary-green">
                                    {currentRate !== undefined ? formatRateValue(currentRate) : "—"}
                                </span>{" "}
                                Virtual Credits
                            </div>

                            <div className="pt-2 border-t border-border-muted/70 space-y-1.5 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-text-secondary">Default rate:</span>
                                    <span className="font-mono font-medium text-text-primary">
                                        {defaultRate !== undefined
                                            ? `1 INR = ${formatRateValue(defaultRate)} Credits`
                                            : "—"}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-text-secondary">Last updated:</span>
                                    <span className="text-text-primary">
                                        {lastUpdatedSplit
                                            ? `${lastUpdatedSplit.date}, ${lastUpdatedSplit.time}`
                                            : "Never modified"}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-text-secondary">Updated by:</span>
                                    <span className="text-text-primary truncate max-w-[200px]">
                                        {data?.updatedBy
                                            ? formatActorName(data.updatedBy)
                                            : "System"}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Update Form */}
                        <form
                            onSubmit={(e) => void handleSubmit(e)}
                            className="lg:col-span-7 rounded-xl border border-border-muted bg-panel-2/25 p-4 space-y-4"
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label
                                        htmlFor="admin-currency-rate-input"
                                        className="block text-xs font-medium text-text-secondary mb-1.5"
                                    >
                                        New Rate (Credits per 1 INR)
                                    </label>
                                    <input
                                        id="admin-currency-rate-input"
                                        type="number"
                                        min={1}
                                        max={10000}
                                        step="0.01"
                                        value={rateInput}
                                        onChange={(e) => setDraftRate(e.target.value)}
                                        placeholder="e.g. 10"
                                        className="w-full rounded-lg bg-panel border border-border-muted px-3 py-2 text-sm font-mono font-semibold text-text-primary focus:outline-none focus:border-primary-green transition-colors"
                                    />
                                    {rateValidationHint && (
                                        <p className="mt-1 text-[11px] text-amber-400">
                                            {rateValidationHint}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label
                                            htmlFor="admin-currency-rate-reason"
                                            className="text-xs font-medium text-text-secondary"
                                        >
                                            Reason (Optional)
                                        </label>
                                        <span className="text-[10px] text-text-secondary tabular-nums">
                                            {reason.length}/250
                                        </span>
                                    </div>
                                    <input
                                        id="admin-currency-rate-reason"
                                        type="text"
                                        maxLength={250}
                                        value={reason}
                                        onChange={(e) => setReason(e.target.value)}
                                        placeholder="e.g. Festive bonus rate"
                                        className="w-full rounded-lg bg-panel border border-border-muted px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:border-primary-green transition-colors"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-border-muted/60">
                                <div className="text-xs text-text-secondary">
                                    Live preview:{" "}
                                    <span className="font-mono font-semibold text-text-primary">
                                        ₹100 ={" "}
                                        {isInBounds
                                            ? `${formatINR(100 * parsedRate)} Virtual Credits`
                                            : "—"}
                                    </span>
                                </div>

                                <div className="flex items-center gap-2 self-end sm:self-auto">
                                    {draftRate !== null && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setDraftRate(null);
                                                setReason("");
                                            }}
                                            disabled={updateRateMutation.isPending}
                                            className="px-3 py-1.5 rounded-lg border border-border-muted text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-panel-2 transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            Reset
                                        </button>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={!canSubmit}
                                        className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {updateRateMutation.isPending && <Spinner size="sm" />}
                                        <span>
                                            {updateRateMutation.isPending
                                                ? "Updating..."
                                                : "Update Rate"}
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                )}
            </section>

            {/* Rate Change History Table */}
            <AdminDataTableCard
                title="Rate Change History"
                subtitle="Audit log of virtual currency exchange rate updates."
                isFetching={isFetching}
                isLoading={isLoading}
                hasData={history.length > 0}
                errorMessage={
                    error
                        ? extractApiErrorMessage(error, "Failed to load currency rate history")
                        : null
                }
                onRetry={() => void refetch()}
                loadingLabel="Loading rate history..."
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
                            d="M12 6v6l4 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                    </svg>
                }
                emptyTitle="No rate changes yet"
                emptyDescription="The virtual currency rate is still using its initial default configuration."
                page={page}
                totalPages={totalPages}
                totalItems={totalHistory}
                pageSize={PAGE_LIMIT}
                itemCount={history.length}
                itemLabel="changes"
                onPageChange={setPage}
                viewportClassName="min-h-[240px] max-h-[420px] custom-scrollbar"
            >
                <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-panel-2 border-b border-border-muted shadow-xs">
                        <tr className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                            <th className="py-3 px-4 bg-panel-2">Date &amp; Time</th>
                            <th className="py-3 px-4 bg-panel-2">Change</th>
                            <th className="py-3 px-4 bg-panel-2">Reason</th>
                            <th className="py-3 px-4 bg-panel-2">Updated By</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-muted/60 text-xs">
                        {history.map((entry) => {
                            const split = formatSplitDateTime(entry.createdAt, {
                                hour12: true,
                                includeYear: true,
                            });
                            const delta = Math.round((entry.newRate - entry.previousRate) * 100) / 100;
                            const isIncrease = delta > 0;

                            return (
                                <tr
                                    key={entry.id}
                                    className="hover:bg-panel-2/40 transition-colors"
                                >
                                    <td className="py-3 px-4 whitespace-nowrap">
                                        <div className="text-xs font-medium text-text-primary">
                                            {split.date}
                                        </div>
                                        <div className="text-[11px] text-text-secondary mt-0.5">
                                            {split.time}
                                        </div>
                                    </td>

                                    <td className="py-3 px-4 whitespace-nowrap">
                                        <div className="flex items-center gap-2 font-mono">
                                            <span className="text-text-secondary">
                                                {formatRateValue(entry.previousRate)}x
                                            </span>
                                            <span className="text-text-secondary/70">&rarr;</span>
                                            <span className="font-semibold text-text-primary">
                                                {formatRateValue(entry.newRate)}x
                                            </span>
                                            <span
                                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                                    isIncrease
                                                        ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25"
                                                        : "bg-rose-500/15 text-rose-400 border border-rose-500/25"
                                                }`}
                                            >
                                                {isIncrease ? "+" : ""}
                                                {formatRateValue(delta)}
                                            </span>
                                        </div>
                                    </td>

                                    <td className="py-3 px-4 max-w-[280px]">
                                        <span className="text-text-primary break-words">
                                            {entry.reason || "—"}
                                        </span>
                                    </td>

                                    <td className="py-3 px-4 whitespace-nowrap">
                                        <div className="text-xs font-medium text-text-primary">
                                            {formatActorName(entry.updatedBy)}
                                        </div>
                                        {entry.updatedBy?.email && (
                                            <div className="text-[11px] text-text-secondary mt-0.5">
                                                {entry.updatedBy.email}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </AdminDataTableCard>
        </div>
    );
};
