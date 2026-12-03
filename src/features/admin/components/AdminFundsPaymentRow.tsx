import type { FC } from "react";
import { Spinner, StatusBadge, UserAvatar } from "@/components/ui";
import { formatINR, formatSplitDateTime } from "@/utils";
import type { AdminPaymentListItemDTO } from "../types";

export interface AdminFundsPaymentRowProps {
    payment: AdminPaymentListItemDTO;
    isReconciling: boolean;
    onInspect: (payment: AdminPaymentListItemDTO) => void;
    onReconcile: (payment: AdminPaymentListItemDTO) => void;
}

/**
 * Renders a single payment row in the Admin Top-Up Revenue Ledger.
 */
export const AdminFundsPaymentRow: FC<AdminFundsPaymentRowProps> = ({
    payment,
    isReconciling,
    onInspect,
    onReconcile,
}) => {
    const timeInfo = formatSplitDateTime(payment.createdAt, {
        hour12: true,
        includeYear: true,
    });
    const fullName = `${payment.user.firstName} ${payment.user.lastName}`.trim();
    const isPending = payment.status === "PENDING";

    return (
        <tr
            onClick={() => onInspect(payment)}
            className="hover:bg-panel-2/40 transition-colors cursor-pointer group"
        >
            <td className="py-3 px-4 whitespace-nowrap">
                <div className="font-mono text-xs font-semibold text-text-primary group-hover:text-primary-green transition-colors">
                    #{payment.id.slice(0, 8)}
                </div>
                <div className="text-[11px] text-text-secondary mt-0.5">
                    <span>{timeInfo.time}</span> &bull; <span>{timeInfo.date}</span>
                </div>
            </td>

            <td className="py-3 px-4 whitespace-nowrap">
                <div className="flex items-center gap-2.5">
                    <UserAvatar
                        firstName={payment.user.firstName}
                        lastName={payment.user.lastName}
                        src={payment.user.profileImage}
                        size="sm"
                    />
                    <div className="min-w-0">
                        <div className="text-xs font-semibold text-text-primary truncate max-w-[160px]">
                            {fullName || "User"}
                        </div>
                        <div className="text-[11px] text-text-secondary truncate max-w-[180px]">
                            {payment.user.email}
                        </div>
                    </div>
                </div>
            </td>

            <td className="py-3 px-4 text-right font-mono whitespace-nowrap">
                <span className="font-semibold text-text-primary">
                    ₹{formatINR(payment.realAmount)}
                </span>
            </td>

            <td className="py-3 px-4 text-right font-mono whitespace-nowrap">
                <span className="font-semibold text-emerald-400">
                    +₹{formatINR(payment.virtualAmount)}
                </span>
            </td>

            <td className="py-3 px-4 whitespace-nowrap">
                <div className="font-mono text-[11px] text-text-primary truncate max-w-[170px]">
                    {payment.orderId}
                </div>
                <div className="font-mono text-[10px] text-text-secondary truncate max-w-[170px] mt-0.5">
                    {payment.paymentId || "—"}
                </div>
            </td>

            <td className="py-3 px-4 whitespace-nowrap">
                <StatusBadge status={payment.status} variant="admin" />
            </td>

            <td
                className="py-3 px-4 text-right whitespace-nowrap"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="inline-flex items-center gap-1.5 justify-end">
                    <button
                        type="button"
                        onClick={() => onInspect(payment)}
                        className="px-2.5 py-1 text-[11px] font-medium text-text-secondary hover:text-text-primary bg-panel-2/70 hover:bg-panel-2 rounded border border-border-muted transition-colors cursor-pointer"
                    >
                        Details
                    </button>

                    {isPending && (
                        <button
                            type="button"
                            disabled={isReconciling}
                            onClick={() => onReconcile(payment)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-amber-400 hover:text-black hover:bg-amber-400 rounded border border-amber-400/30 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Reconcile payment status with Razorpay"
                        >
                            {isReconciling && <Spinner size="sm" />}
                            <span>{isReconciling ? "Reconciling..." : "Reconcile"}</span>
                        </button>
                    )}
                </div>
            </td>
        </tr>
    );
};
