import { useId } from "react";
import { useCopyToClipboard } from "@/hooks";
import { DrawerShell, ModalCloseButton, Spinner, StatusBadge } from "@/components/ui";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { formatDateTimeINR, formatINR } from "@/utils";
import type { AdminPaymentListItemDTO } from "../types";

interface AdminFundsPaymentDetailsDrawerProps {
    payment: AdminPaymentListItemDTO | null;
    isReconciling?: boolean;
    onReconcile?: (payment: AdminPaymentListItemDTO) => void;
    onClose: () => void;
}

/**
 * Right-side slide-over drawer displaying top-up audit details, gateway IDs, and reconciliation actions.
 */
export function AdminFundsPaymentDetailsDrawer({
    payment,
    isReconciling = false,
    onReconcile,
    onClose,
}: AdminFundsPaymentDetailsDrawerProps) {
    const titleId = useId();
    const { copiedKey, copy: copyToClipboard } = useCopyToClipboard();

    if (!payment) {
        return (
            <DrawerShell isOpen={false} onClose={onClose}>
                {null}
            </DrawerShell>
        );
    }

    const fullName = `${payment.user.firstName} ${payment.user.lastName}`.trim();
    const isPending = payment.status === "PENDING";

    const remarkText = payment.auditRemark?.trim()
        ? payment.auditRemark.trim()
        : payment.status === "SUCCESS"
        ? "Credited to Margin"
        : payment.status === "FAILED"
        ? "Payment failed or cancelled"
        : "Awaiting gateway confirmation";

    const remarkToneClass =
        payment.status === "SUCCESS"
            ? "bg-green/10 border-green/20 text-green"
            : payment.status === "FAILED"
            ? "bg-red/10 border-red/20 text-red"
            : "bg-amber-500/10 border-amber-500/20 text-amber-400";

    const gatewayFields = [
        { key: "orderId", label: "Gateway Order ID", value: payment.orderId },
        { key: "paymentId", label: "Gateway Payment ID", value: payment.paymentId },
    ] as const;

    return (
        <DrawerShell
            isOpen
            onClose={onClose}
            ariaLabelledBy={titleId}
            backdropClassName="bg-black/60 backdrop-blur-xs"
            panelClassName="max-w-xl bg-panel border-l border-border-muted h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200"
        >
            <header className="p-5 border-b border-border-muted flex items-center justify-between shrink-0 bg-panel-2/40">
                <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 rounded text-xs font-bold tracking-wider uppercase bg-green/10 text-green border border-green/20">
                        TOP-UP
                    </span>
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 id={titleId} className="text-base font-bold text-text-primary tracking-tight">
                                ₹{formatINR(payment.realAmount)}
                            </h3>
                            <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-panel-2 border border-border-muted text-text-secondary">
                                INR
                            </span>
                        </div>
                        <p className="text-xs text-text-secondary mt-0.5">
                            +₹{formatINR(payment.virtualAmount)} Virtual Margin Credit
                        </p>
                    </div>
                </div>

                <ModalCloseButton
                    onClick={onClose}
                    ariaLabel="Close drawer"
                    className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-panel-2 transition-colors cursor-pointer"
                    iconClassName="w-5 h-5"
                />
            </header>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-6 text-xs">
                <div className="flex items-center justify-between p-3 rounded-lg bg-panel-2 border border-border-muted gap-3">
                    <div className="min-w-0">
                        <span className="text-[11px] text-text-secondary uppercase tracking-wider font-medium">
                            Reference ID
                        </span>
                        <p className="text-sm font-mono font-semibold text-text-primary truncate">
                            {payment.id}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => void copyToClipboard(payment.id, payment.id)}
                        className="px-2.5 py-1 rounded bg-panel border border-border-muted text-[11px] font-medium text-text-secondary hover:text-text-primary transition-colors cursor-pointer shrink-0"
                    >
                        {copiedKey === payment.id ? "Copied!" : "Copy ID"}
                    </button>
                </div>

                <div className="space-y-2">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-panel-2/50 border border-border-muted">
                        <span className="text-text-secondary font-medium">Settlement Status</span>
                        <StatusBadge status={payment.status} variant="admin" bordered />
                    </div>

                    <div className={`p-3 rounded-lg border ${remarkToneClass}`}>
                        <span className="font-semibold block mb-0.5">Audit Remark:</span>
                        <span>{remarkText}</span>
                    </div>
                </div>

                <section className="rounded-lg border border-border-muted bg-panel-2/40 p-4 space-y-3">
                    <h4 className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                        Trader Information
                    </h4>
                    <div className="flex items-center gap-3">
                        <UserAvatar
                            src={payment.user.profileImage}
                            firstName={payment.user.firstName}
                            lastName={payment.user.lastName}
                            size="md"
                        />
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-text-primary">
                                {fullName || "User"}
                            </p>
                            <p className="text-xs text-text-secondary truncate">
                                {payment.user.email}
                            </p>
                        </div>
                        <div className="text-right">
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-panel-2 border border-border-muted text-text-secondary">
                                {payment.user.id}
                            </span>
                        </div>
                    </div>
                </section>

                <section className="rounded-lg border border-border-muted bg-panel-2/40 p-4 space-y-3">
                    <h4 className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                        Gateway &amp; Ledger Details
                    </h4>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                            <span className="text-text-secondary block">Real Paid</span>
                            <span className="text-sm font-mono font-semibold text-text-primary">
                                ₹{formatINR(payment.realAmount)}
                            </span>
                        </div>
                        <div>
                            <span className="text-text-secondary block">Virtual Credited</span>
                            <span className="text-sm font-mono font-semibold text-emerald-400">
                                +₹{formatINR(payment.virtualAmount)}
                            </span>
                        </div>
                    </div>

                    <div className="space-y-2.5 pt-3 border-t border-border-muted/60">
                        {gatewayFields.map((field) => (
                            <div
                                key={field.key}
                                className="flex items-center justify-between gap-3"
                            >
                                <span className="text-text-secondary shrink-0">{field.label}</span>
                                {field.value ? (
                                    <div className="flex items-center gap-2 min-w-0">
                                        <span className="font-mono text-text-primary truncate">
                                            {field.value}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                void copyToClipboard(field.value!, field.key)
                                            }
                                            className="px-2 py-0.5 rounded bg-panel border border-border-muted text-[10px] font-medium text-text-secondary hover:text-text-primary transition-colors cursor-pointer shrink-0"
                                        >
                                            {copiedKey === field.key ? "Copied!" : "Copy"}
                                        </button>
                                    </div>
                                ) : (
                                    <span className="font-mono text-text-secondary">—</span>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border-muted/60">
                        <div>
                            <span className="text-text-secondary block">Created At</span>
                            <span className="font-mono text-text-primary font-medium">
                                {formatDateTimeINR(payment.createdAt, { includeSeconds: true })}
                            </span>
                        </div>
                        <div>
                            <span className="text-text-secondary block">Updated At</span>
                            <span className="font-mono text-text-primary font-medium">
                                {formatDateTimeINR(payment.updatedAt, { includeSeconds: true })}
                            </span>
                        </div>
                    </div>
                </section>
            </div>

            <footer className="p-4 border-t border-border-muted flex items-center justify-between shrink-0 bg-panel-2/40">
                <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg bg-panel border border-border-muted text-xs font-medium text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                >
                    Close
                </button>

                {isPending && onReconcile && (
                    <button
                        type="button"
                        disabled={isReconciling}
                        onClick={() => onReconcile(payment)}
                        className="px-4 py-2 rounded-lg bg-amber-500/15 border border-amber-500/30 text-xs font-semibold text-amber-400 hover:bg-amber-500 hover:text-black transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                    >
                        {isReconciling && <Spinner size="sm" />}
                        <span>{isReconciling ? "Reconciling..." : "Reconcile Payment"}</span>
                    </button>
                )}
            </footer>
        </DrawerShell>
    );
}
