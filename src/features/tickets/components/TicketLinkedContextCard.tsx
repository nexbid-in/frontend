import type { FC } from "react";
import { SideBadge, StatusBadge } from "@/components/ui";
import { formatDateTimeINR, formatINR } from "@/utils";
import type {
    TicketRelatedOrderDTO,
    TicketRelatedPaymentOrderDTO,
} from "../types";

interface TicketLinkedContextCardProps {
    relatedOrder: TicketRelatedOrderDTO | null;
    relatedPaymentOrder: TicketRelatedPaymentOrderDTO | null;
    variant?: "dash" | "admin";
    compact?: boolean;
}

export const TicketLinkedContextCard: FC<TicketLinkedContextCardProps> = ({
    relatedOrder,
    relatedPaymentOrder,
    variant = "dash",
    compact = false,
}) => {
    if (!relatedOrder && !relatedPaymentOrder) return null;

    const isAdmin = variant === "admin";
    const cardClass = isAdmin
        ? "rounded-xl border border-border-muted bg-panel-2/45 p-4 space-y-3"
        : "rounded-xl border border-dash-border bg-dash-panel-2/60 p-3.5 space-y-2.5";
    const headingClass = isAdmin ? "text-text-secondary" : "text-dash-text-muted";
    const labelClass = isAdmin ? "text-text-secondary" : "text-dash-text-muted";
    const valueClass = isAdmin ? "text-text-primary" : "text-dash-text";
    const dividerClass = isAdmin ? "border-border-muted/60" : "border-dash-border/70";

    return (
        <div className="space-y-3">
            {relatedOrder && (
                <section className={cardClass}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 min-w-0">
                            <span
                                className={`text-[10px] font-semibold uppercase tracking-wider ${headingClass}`}
                            >
                                Linked Order
                            </span>
                            <span className={`text-xs font-bold ${valueClass}`}>
                                {relatedOrder.symbol}
                            </span>
                            <SideBadge
                                side={relatedOrder.side}
                                variant={isAdmin ? "admin" : "subtle"}
                            />
                        </div>
                        <StatusBadge
                            status={relatedOrder.status}
                            variant={isAdmin ? "admin" : "dash"}
                        />
                    </div>

                    <div
                        className={`grid ${
                            compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"
                        } gap-2.5 pt-2 border-t ${dividerClass} text-xs`}
                    >
                        <div>
                            <span className={`block text-[11px] ${labelClass}`}>Type / Product</span>
                            <span className={`font-semibold ${valueClass}`}>
                                {relatedOrder.orderType} · {relatedOrder.productType}
                            </span>
                        </div>
                        <div>
                            <span className={`block text-[11px] ${labelClass}`}>Quantity</span>
                            <span className={`font-semibold font-mono ${valueClass}`}>
                                {relatedOrder.quantity}
                            </span>
                        </div>
                        <div>
                            <span className={`block text-[11px] ${labelClass}`}>Order / Avg Price</span>
                            <span className={`font-semibold font-mono ${valueClass}`}>
                                {relatedOrder.averagePrice
                                    ? `₹${formatINR(relatedOrder.averagePrice)}`
                                    : relatedOrder.price
                                    ? `₹${formatINR(relatedOrder.price)}`
                                    : "Market"}
                            </span>
                        </div>
                        <div>
                            <span className={`block text-[11px] ${labelClass}`}>Placed At</span>
                            <span className={`font-medium ${valueClass}`}>
                                {formatDateTimeINR(relatedOrder.createdAt)}
                            </span>
                        </div>
                    </div>

                    <div className={`text-[11px] font-mono ${labelClass} truncate`}>
                        Order ID: {relatedOrder.id}
                    </div>

                    {relatedOrder.rejectionReason && (
                        <div className="rounded-lg bg-rose-500/10 border border-rose-500/20 px-3 py-2 text-xs text-rose-400">
                            <span className="font-semibold">Rejection Reason: </span>
                            {relatedOrder.rejectionReason}
                        </div>
                    )}
                </section>
            )}

            {relatedPaymentOrder && (
                <section className={cardClass}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 min-w-0">
                            <span
                                className={`text-[10px] font-semibold uppercase tracking-wider ${headingClass}`}
                            >
                                Linked Top-up Payment
                            </span>
                            <span className={`text-xs font-mono font-bold ${valueClass}`}>
                                {relatedPaymentOrder.id}
                            </span>
                        </div>
                        <StatusBadge
                            status={relatedPaymentOrder.status}
                            variant={isAdmin ? "admin" : "dash"}
                        />
                    </div>

                    <div
                        className={`grid ${
                            compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"
                        } gap-2.5 pt-2 border-t ${dividerClass} text-xs`}
                    >
                        <div>
                            <span className={`block text-[11px] ${labelClass}`}>Real Paid</span>
                            <span className={`font-semibold font-mono ${valueClass}`}>
                                ₹{formatINR(relatedPaymentOrder.realAmount)}
                            </span>
                        </div>
                        <div>
                            <span className={`block text-[11px] ${labelClass}`}>Virtual Margin</span>
                            <span className="font-semibold font-mono text-primary-green">
                                +₹{formatINR(relatedPaymentOrder.virtualAmount)}
                            </span>
                        </div>
                        <div>
                            <span className={`block text-[11px] ${labelClass}`}>Gateway Order ID</span>
                            <span className={`font-mono text-[11px] break-all ${valueClass}`}>
                                {relatedPaymentOrder.orderId}
                            </span>
                        </div>
                        <div>
                            <span className={`block text-[11px] ${labelClass}`}>Created At</span>
                            <span className={`font-medium ${valueClass}`}>
                                {formatDateTimeINR(relatedPaymentOrder.createdAt)}
                            </span>
                        </div>
                    </div>

                    {relatedPaymentOrder.paymentId && (
                        <div className={`text-[11px] font-mono ${labelClass} truncate`}>
                            Gateway Payment ID: {relatedPaymentOrder.paymentId}
                        </div>
                    )}

                    {relatedPaymentOrder.auditRemark && (
                        <div
                            className={`rounded-lg px-3 py-2 text-xs border ${
                                relatedPaymentOrder.status === "FAILED"
                                    ? "bg-rose-500/10 border-rose-500/20 text-rose-400"
                                    : isAdmin
                                    ? "bg-panel border-border-muted text-text-secondary"
                                    : "bg-dash-panel border-dash-border text-dash-text-muted"
                            }`}
                        >
                            <span className="font-semibold">Audit Remark: </span>
                            {relatedPaymentOrder.auditRemark}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
};
