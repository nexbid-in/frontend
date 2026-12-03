import type { FC } from "react";
import { ModalCloseButton, ModalShell, Spinner, StatusBadge } from "@/components/ui";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { formatINR, formatSplitDateTime } from "@/utils";
import type { AdminPaymentListItemDTO } from "../types";

interface AdminFundsPaymentDetailsModalProps {
    payment: AdminPaymentListItemDTO | null;
    isReconciling?: boolean;
    onReconcile?: (payment: AdminPaymentListItemDTO) => void;
    onClose: () => void;
}

/**
 * Displays full gateway audit identifiers, amounts, and timestamps for a top-up payment.
 */
export const AdminFundsPaymentDetailsModal: FC<AdminFundsPaymentDetailsModalProps> = ({
    payment,
    isReconciling = false,
    onReconcile,
    onClose,
}) => {
    const { copiedKey, copy } = useCopyToClipboard();

    if (!payment) return null;

    const fullName = `${payment.user.firstName} ${payment.user.lastName}`.trim();
    const createdAt = formatSplitDateTime(payment.createdAt, { hour12: true, includeYear: true });
    const updatedAt = formatSplitDateTime(payment.updatedAt, { hour12: true, includeYear: true });

    const remarkText = payment.auditRemark?.trim()
        ? payment.auditRemark.trim()
        : payment.status === "SUCCESS"
        ? "Credited to Margin"
        : payment.status === "FAILED"
        ? "Payment failed or cancelled"
        : "Awaiting gateway confirmation";

    const remarkToneClass =
        payment.status === "SUCCESS"
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
            : payment.status === "FAILED"
            ? "border-rose-500/30 bg-rose-500/10 text-rose-400"
            : "border-amber-500/30 bg-amber-500/10 text-amber-400";

    const copyableFields = [
        { key: "id", label: "Payment Ref ID", value: payment.id },
        { key: "orderId", label: "Gateway Order ID", value: payment.orderId },
        { key: "paymentId", label: "Gateway Payment ID", value: payment.paymentId },
        { key: "userId", label: "User ID", value: payment.userId },
    ] as const;

    return (
        <ModalShell
            isOpen={true}
            onClose={onClose}
            ariaLabelledBy="admin-payment-details-title"
            panelClassName="max-w-lg bg-dash-panel border border-dash-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
            <div className="flex items-center justify-between px-5 py-4 border-b border-dash-border">
                <div id="admin-payment-details-title" className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-base font-bold text-dash-text tracking-tight">
                        Top-Up Audit
                    </span>
                    <StatusBadge status={payment.status} variant="admin" />
                </div>
                <ModalCloseButton onClick={onClose} ariaLabel="Close payment details" />
            </div>

            <div className="p-5 space-y-4">
                <div className={`rounded-lg border p-3.5 ${remarkToneClass}`}>
                    <div className="text-[10px] font-semibold uppercase tracking-wider">
                        Audit Remark
                    </div>
                    <p className="text-xs text-dash-text mt-1 leading-relaxed break-words">
                        {remarkText}
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg border border-dash-border bg-dash-panel-2/50 p-3.5">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-dash-text-muted">
                            Real Paid
                        </div>
                        <div className="text-lg font-bold font-mono text-dash-text mt-1">
                            ₹{formatINR(payment.realAmount)}
                        </div>
                    </div>
                    <div className="rounded-lg border border-dash-border bg-dash-panel-2/50 p-3.5">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-dash-text-muted">
                            Virtual Credited
                        </div>
                        <div className="text-lg font-bold font-mono text-emerald-400 mt-1">
                            +₹{formatINR(payment.virtualAmount)}
                        </div>
                    </div>
                </div>

                <div className="rounded-lg border border-dash-border bg-dash-panel-2/50 p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-dash-text-muted">Customer</span>
                        <span className="font-medium text-dash-text text-right">
                            {fullName || "User"} ({payment.user.email})
                        </span>
                    </div>

                    {copyableFields.map((field) => (
                        <div key={field.key} className="flex items-center justify-between gap-3">
                            <span className="text-dash-text-muted shrink-0">{field.label}</span>
                            {field.value ? (
                                <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="font-mono text-dash-text truncate">
                                        {field.value}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => void copy(field.value!, field.key)}
                                        className="p-1 rounded text-dash-text-muted hover:text-dash-text hover:bg-dash-panel transition-colors cursor-pointer shrink-0"
                                        title={`Copy ${field.label}`}
                                        aria-label={`Copy ${field.label}`}
                                    >
                                        {copiedKey === field.key ? (
                                            <svg
                                                className="w-3.5 h-3.5 text-emerald-400"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <polyline points="20 6 9 17 4 12" />
                                            </svg>
                                        ) : (
                                            <svg
                                                className="w-3.5 h-3.5"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                            ) : (
                                <span className="font-mono text-dash-text-muted">—</span>
                            )}
                        </div>
                    ))}

                    <div className="flex items-center justify-between gap-3 pt-1 border-t border-dash-border/70">
                        <span className="text-dash-text-muted">Created At</span>
                        <span className="font-mono text-dash-text">
                            {createdAt.date} • {createdAt.time}
                        </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                        <span className="text-dash-text-muted">Updated At</span>
                        <span className="font-mono text-dash-text">
                            {updatedAt.date} • {updatedAt.time}
                        </span>
                    </div>
                </div>
            </div>

            <div className="px-5 py-3.5 border-t border-dash-border bg-dash-panel-2/30 flex items-center justify-end gap-2.5">
                {payment.status === "PENDING" && onReconcile && (
                    <button
                        type="button"
                        disabled={isReconciling}
                        onClick={() => onReconcile(payment)}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-md bg-amber-500/15 text-amber-400 hover:bg-amber-500 hover:text-black border border-amber-500/30 transition-all cursor-pointer disabled:opacity-50"
                    >
                        {isReconciling && <Spinner size="sm" />}
                        <span>{isReconciling ? "Reconciling..." : "Reconcile Payment"}</span>
                    </button>
                )}

                <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-1.5 text-xs font-medium rounded-md border border-dash-border bg-dash-panel text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
                >
                    Close
                </button>
            </div>
        </ModalShell>
    );
};
