import type { FC } from "react";
import { ModalCloseButton, ModalShell, SideBadge, StatusBadge } from "@/components/ui";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { formatINR, formatSplitDateTime } from "@/utils";
import type { OrderResponseDTO } from "../types";

interface OrderDetailsModalProps {
    order: OrderResponseDTO | null;
    onClose: () => void;
}

/**
 * Displays lifecycle timestamps, status reasons, and non-tabular metadata for a completed or closed order.
 */
export const OrderDetailsModal: FC<OrderDetailsModalProps> = ({ order, onClose }) => {
    const { copiedKey, copy } = useCopyToClipboard();

    if (!order) return null;

    const isExecuted = order.status === "EXECUTED";
    const isRejected = order.status === "REJECTED";
    const isCancelled = order.status === "CANCELLED";

    const reasonText = order.rejectionReason?.trim()
        ? order.rejectionReason.trim()
        : isRejected
        ? "No reason recorded"
        : "Order cancelled by user";

    const createdAtParts = formatSplitDateTime(order.createdAt, {
        hour12: false,
        includeYear: true,
    });
    const updatedAtParts = formatSplitDateTime(order.updatedAt || order.createdAt, {
        hour12: false,
        includeYear: true,
    });

    const hasAveragePrice = order.averagePrice !== null && order.averagePrice > 0;
    const totalTradeValue =
        isExecuted && hasAveragePrice ? order.filledQuantity * (order.averagePrice ?? 0) : null;

    const hasPriceImprovement =
        isExecuted &&
        order.orderType === "LIMIT" &&
        order.price !== null &&
        order.averagePrice !== null &&
        order.price !== order.averagePrice;

    const hasTriggerPrice = order.triggerPrice !== undefined && order.triggerPrice !== null;

    const terminalStepLabel = isExecuted
        ? "Executed"
        : isRejected
        ? "Rejected"
        : "Cancelled";

    const terminalDotClass = isExecuted
        ? "bg-emerald-500 ring-emerald-500/20"
        : isRejected
        ? "bg-rose-500 ring-rose-500/20"
        : "bg-amber-500 ring-amber-500/20";

    return (
        <ModalShell
            isOpen={true}
            onClose={onClose}
            ariaLabelledBy="order-details-modal-title"
            panelClassName="max-w-md bg-dash-panel border border-dash-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
            <div className="flex items-center justify-between px-5 py-4 border-b border-dash-border">
                <div id="order-details-modal-title" className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-bold text-dash-text tracking-tight">
                        {order.symbol}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-dash-panel-2 text-dash-text-muted border border-dash-border font-medium">
                        NSE
                    </span>
                    <SideBadge side={order.side} variant="solid-border" />
                    <StatusBadge status={order.status} variant="dash" isAmo={order.isAmo} />
                </div>
                <ModalCloseButton onClick={onClose} ariaLabel="Close order details" />
            </div>

            <div className="p-5 space-y-4">
                {(isCancelled || isRejected) && (
                    <div
                        className={`rounded-lg border p-3.5 flex items-start gap-3 ${
                            isRejected
                                ? "border-rose-500/30 bg-rose-500/10 text-rose-400"
                                : "border-amber-500/30 bg-amber-500/10 text-amber-400"
                        }`}
                    >
                        {isRejected ? (
                            <svg
                                className="w-4 h-4 shrink-0 mt-0.5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <circle cx="12" cy="12" r="10" />
                                <line x1="12" y1="8" x2="12" y2="12" />
                                <line x1="12" y1="16" x2="12.01" y2="16" />
                            </svg>
                        ) : (
                            <svg
                                className="w-4 h-4 shrink-0 mt-0.5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <circle cx="12" cy="12" r="10" />
                                <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                            </svg>
                        )}
                        <div className="space-y-1 min-w-0">
                            <div className="text-[11px] font-semibold uppercase tracking-wider">
                                {isRejected ? "Rejection Reason" : "Cancellation Reason"}
                            </div>
                            <p className="text-xs text-dash-text leading-relaxed break-words">
                                {reasonText}
                            </p>
                        </div>
                    </div>
                )}

                <div className="rounded-lg border border-dash-border bg-dash-panel-2/40 p-3.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-dash-text-muted mb-3">
                        Order Lifecycle
                    </div>
                    <div className="relative pl-5 space-y-4">
                        <div
                            className="absolute left-[5px] top-1.5 bottom-1.5 w-px bg-dash-border"
                            aria-hidden="true"
                        />

                        <div className="relative flex items-start justify-between gap-3">
                            <span
                                className="absolute -left-5 top-1 w-2.5 h-2.5 rounded-full bg-dash-text-muted ring-4 ring-dash-panel-2"
                                aria-hidden="true"
                            />
                            <div>
                                <div className="text-xs font-semibold text-dash-text">
                                    Order Placed
                                </div>
                                {order.isAmo && (
                                    <div className="text-[11px] text-indigo-400 mt-0.5">
                                        After Market Order (AMO)
                                    </div>
                                )}
                            </div>
                            <div className="text-right font-mono text-[11px] text-dash-text-muted shrink-0">
                                <div>{createdAtParts.time}</div>
                                <div className="text-[10px]">{createdAtParts.date}</div>
                            </div>
                        </div>

                        <div className="relative flex items-start justify-between gap-3">
                            <span
                                className={`absolute -left-5 top-1 w-2.5 h-2.5 rounded-full ring-4 ${terminalDotClass}`}
                                aria-hidden="true"
                            />
                            <div className="text-xs font-semibold text-dash-text">
                                {terminalStepLabel}
                            </div>
                            <div className="text-right font-mono text-[11px] text-dash-text-muted shrink-0">
                                <div>{updatedAtParts.time}</div>
                                <div className="text-[10px]">{updatedAtParts.date}</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="rounded-lg border border-dash-border bg-dash-panel-2/50 p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-dash-text-muted shrink-0">Order ID</span>
                        <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-mono text-dash-text truncate">{order.id}</span>
                            <button
                                type="button"
                                onClick={() => void copy(order.id, order.id)}
                                className="p-1 rounded text-dash-text-muted hover:text-dash-text hover:bg-dash-panel transition-colors cursor-pointer shrink-0"
                                title="Copy Order ID"
                                aria-label="Copy Order ID"
                            >
                                {copiedKey === order.id ? (
                                    <svg
                                        className="w-3.5 h-3.5 text-emerald-400"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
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
                                        aria-hidden="true"
                                    >
                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                        <span className="text-dash-text-muted">Session</span>
                        {order.isAmo ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 uppercase tracking-wider">
                                AMO
                            </span>
                        ) : (
                            <span className="font-medium text-dash-text">Regular</span>
                        )}
                    </div>

                    {totalTradeValue !== null && (
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-dash-text-muted">Total Trade Value</span>
                            <span className="font-mono font-semibold text-dash-text">
                                ₹{formatINR(totalTradeValue)}
                            </span>
                        </div>
                    )}

                    {hasPriceImprovement && (
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-dash-text-muted">Price Improvement</span>
                            <span className="font-mono text-emerald-400 font-medium">
                                Limit ₹{formatINR(order.price!)} → Filled ₹
                                {formatINR(order.averagePrice!)}
                            </span>
                        </div>
                    )}

                    {hasTriggerPrice && (
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-dash-text-muted">Trigger Price</span>
                            <span className="font-mono font-semibold text-dash-text">
                                ₹{formatINR(order.triggerPrice!)}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            <div className="px-5 py-3.5 border-t border-dash-border bg-dash-panel-2/30 flex justify-end">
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
