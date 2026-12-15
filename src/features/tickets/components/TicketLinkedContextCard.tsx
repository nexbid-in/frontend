import type { FC } from "react";
import { SideBadge, StatusBadge } from "@/components/ui";
import { useCopyToClipboard } from "@/hooks";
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
    embedded?: boolean;
}

export const TicketLinkedContextCard: FC<TicketLinkedContextCardProps> = ({
    relatedOrder,
    relatedPaymentOrder,
    variant = "dash",
    compact = false,
    embedded = false,
}) => {
    const { copiedKey, copy } = useCopyToClipboard();

    if (!relatedOrder && !relatedPaymentOrder) return null;

    const isAdmin = variant === "admin";
    const cardPadding = compact ? "p-3 space-y-2" : "p-4 space-y-3";
    const cardClass = embedded
        ? "space-y-2.5"
        : isAdmin
        ? `rounded-xl border border-border-muted bg-panel-2/50 ${cardPadding}`
        : `rounded-xl border border-dash-border bg-dash-panel-2/50 ${cardPadding}`;
    const headingClass = isAdmin ? "text-text-secondary" : "text-dash-text-muted";
    const labelClass = isAdmin ? "text-text-secondary" : "text-dash-text-muted";
    const valueClass = isAdmin ? "text-text-primary" : "text-dash-text";
    const dividerClass = isAdmin ? "border-border-muted/60" : "border-dash-border/70";
    const pillClass = isAdmin
        ? "bg-panel border-border-muted text-text-secondary hover:text-text-primary"
        : "bg-dash-panel border-dash-border text-dash-text-muted hover:text-dash-text";

    return (
        <div className="space-y-3">
            {relatedOrder && (
                <section className={cardClass}>
                    <div className="flex items-center justify-between gap-2">
                        <span
                            className={`text-[11px] font-semibold uppercase tracking-wider ${headingClass}`}
                        >
                            Linked Order
                        </span>
                        <StatusBadge
                            status={relatedOrder.status}
                            variant={isAdmin ? "admin" : "dash"}
                        />
                    </div>

                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 min-w-0">
                            <span className={`text-sm font-bold ${valueClass}`}>
                                {relatedOrder.symbol}
                            </span>
                            <SideBadge
                                side={relatedOrder.side}
                                variant={isAdmin ? "admin" : "subtle"}
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => void copy(relatedOrder.id, `order-${relatedOrder.id}`)}
                            className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors cursor-pointer ${pillClass}`}
                            title="Copy Order ID"
                        >
                            {copiedKey === `order-${relatedOrder.id}`
                                ? "Copied!"
                                : `#${relatedOrder.id.slice(0, 8)}`}
                        </button>
                    </div>

                    <div
                        className={`grid ${
                            compact ? "grid-cols-2 gap-x-3 gap-y-1.5 pt-2" : "grid-cols-2 sm:grid-cols-4 gap-3 pt-2.5"
                        } border-t ${dividerClass} text-xs`}
                    >
                        <div>
                            <span className={`block text-[11px] ${labelClass}`}>
                                Type / Product
                            </span>
                            <span className={`font-semibold ${valueClass}`}>
                                {relatedOrder.orderType} · {relatedOrder.productType}
                            </span>
                        </div>
                        <div>
                            <span className={`block text-[11px] ${labelClass}`}>Quantity</span>
                            <span className={`font-semibold font-mono tabular-nums ${valueClass}`}>
                                {relatedOrder.quantity}
                            </span>
                        </div>
                        <div>
                            <span className={`block text-[11px] ${labelClass}`}>
                                Order / Avg Price
                            </span>
                            <span className={`font-semibold font-mono tabular-nums ${valueClass}`}>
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

                    {relatedOrder.rejectionReason && (
                        <div className="rounded-lg bg-rose-500/10 border-l-2 border-rose-500 px-3 py-2 text-xs text-rose-400">
                            <span className="font-semibold block text-[10px] uppercase tracking-wider mb-0.5 opacity-80">
                                Rejection Reason
                            </span>
                            {relatedOrder.rejectionReason}
                        </div>
                    )}
                </section>
            )}

            {relatedPaymentOrder && (
                <section className={cardClass}>
                    <div className="flex items-center justify-between gap-2">
                        <span
                            className={`text-[11px] font-semibold uppercase tracking-wider ${headingClass}`}
                        >
                            Linked Top-up
                        </span>
                        <StatusBadge
                            status={relatedPaymentOrder.status}
                            variant={isAdmin ? "admin" : "dash"}
                        />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-mono font-bold truncate ${valueClass}`}>
                            {relatedPaymentOrder.id}
                        </span>
                        <button
                            type="button"
                            onClick={() =>
                                void copy(
                                    relatedPaymentOrder.id,
                                    `pay-${relatedPaymentOrder.id}`
                                )
                            }
                            className={`text-[10px] font-medium px-2 py-0.5 rounded border transition-colors cursor-pointer shrink-0 ${pillClass}`}
                        >
                            {copiedKey === `pay-${relatedPaymentOrder.id}` ? "Copied!" : "Copy"}
                        </button>
                    </div>

                    <div
                        className={`grid grid-cols-2 ${
                            compact ? "gap-2 pt-2" : "gap-3 pt-2.5"
                        } border-t ${dividerClass} text-xs`}
                    >
                        <div>
                            <span className={`block text-[11px] ${labelClass}`}>Real Paid</span>
                            <span className={`font-semibold font-mono tabular-nums ${valueClass}`}>
                                ₹{formatINR(relatedPaymentOrder.realAmount)}
                            </span>
                        </div>
                        <div>
                            <span className={`block text-[11px] ${labelClass}`}>
                                Virtual Margin
                            </span>
                            <span className="font-semibold font-mono tabular-nums text-primary-green">
                                +₹{formatINR(relatedPaymentOrder.virtualAmount)}
                            </span>
                        </div>
                        {!compact && (
                            <div className="col-span-2">
                                <span className={`block text-[11px] ${labelClass}`}>
                                    Created At
                                </span>
                                <span className={`font-medium ${valueClass}`}>
                                    {formatDateTimeINR(relatedPaymentOrder.createdAt)}
                                </span>
                            </div>
                        )}
                    </div>

                    <div
                        className={`${
                            compact ? "pt-2 space-y-1" : "pt-2.5 space-y-1.5"
                        } border-t ${dividerClass} text-[11px]`}
                    >
                        {compact && (
                            <div className="flex items-center justify-between gap-2">
                                <span className={labelClass}>Created</span>
                                <span className={`font-medium tabular-nums ${valueClass}`}>
                                    {formatDateTimeINR(relatedPaymentOrder.createdAt)}
                                </span>
                            </div>
                        )}
                        <div className="flex items-center justify-between gap-2">
                            <span className={labelClass}>Gateway Order</span>
                            <button
                                type="button"
                                onClick={() =>
                                    void copy(
                                        relatedPaymentOrder.orderId,
                                        `gw-ord-${relatedPaymentOrder.orderId}`
                                    )
                                }
                                className={`font-mono truncate max-w-[165px] hover:text-primary-green transition-colors cursor-pointer ${valueClass}`}
                                title={`Copy ${relatedPaymentOrder.orderId}`}
                            >
                                {copiedKey === `gw-ord-${relatedPaymentOrder.orderId}`
                                    ? "Copied!"
                                    : relatedPaymentOrder.orderId}
                            </button>
                        </div>

                        {relatedPaymentOrder.paymentId && (() => {
                            const gatewayPaymentId = relatedPaymentOrder.paymentId;
                            return (
                                <div className="flex items-center justify-between gap-2">
                                    <span className={labelClass}>Payment ID</span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            void copy(
                                                gatewayPaymentId,
                                                `gw-pay-${gatewayPaymentId}`
                                            )
                                        }
                                        className={`font-mono truncate max-w-[165px] hover:text-primary-green transition-colors cursor-pointer ${valueClass}`}
                                        title={`Copy ${gatewayPaymentId}`}
                                    >
                                        {copiedKey === `gw-pay-${gatewayPaymentId}`
                                            ? "Copied!"
                                            : gatewayPaymentId}
                                    </button>
                                </div>
                            );
                        })()}
                    </div>

                    {relatedPaymentOrder.auditRemark && (
                        <div
                            className={`rounded-lg px-3 py-2 text-xs border-l-2 ${
                                relatedPaymentOrder.status === "FAILED"
                                    ? "bg-rose-500/10 border-rose-500 text-rose-400"
                                    : isAdmin
                                    ? "bg-panel border-primary-green/60 text-text-secondary"
                                    : "bg-dash-panel border-primary-green/60 text-dash-text-muted"
                            }`}
                        >
                            <span className="font-semibold block text-[10px] uppercase tracking-wider mb-0.5 opacity-80">
                                Audit Remark
                            </span>
                            {relatedPaymentOrder.auditRemark}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
};
