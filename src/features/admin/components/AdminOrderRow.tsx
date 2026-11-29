import type { FC } from "react";
import { SideBadge, StatusBadge } from "@/components/ui";
import { formatINR, formatSplitDateTime } from "@/utils";
import type { AdminOrderListItemDTO } from "../types";

export interface AdminOrderRowProps {
    order: AdminOrderListItemDTO;
    onInspect: (order: AdminOrderListItemDTO) => void;
    onRequestCancel: (order: AdminOrderListItemDTO) => void;
}

/**
 * Single row in the Admin Order Book table.
 */
export const AdminOrderRow: FC<AdminOrderRowProps> = ({
    order,
    onInspect,
    onRequestCancel,
}) => {
    const timeInfo = formatSplitDateTime(order.createdAt, {
        hour12: true,
        includeYear: true,
    });
    const isPending = order.status === "PENDING";
    const isRejected = order.status === "REJECTED";

    return (
        <tr
            onClick={() => onInspect(order)}
            className="hover:bg-panel-2/40 transition-colors cursor-pointer group"
        >
            <td className="py-3 px-4">
                <div className="font-mono text-xs font-semibold text-text-primary group-hover:text-primary-green transition-colors">
                    #{order.id.slice(0, 8)}
                </div>
                <div className="text-[11px] text-text-secondary mt-0.5">
                    <span>{timeInfo.time}</span> &bull; <span>{timeInfo.date}</span>
                </div>
            </td>

            <td className="py-3 px-4">
                <div className="font-mono text-xs font-semibold text-text-primary">
                    {order.user.id}
                </div>
            </td>

            <td className="py-3 px-4">
                <div className="flex items-center gap-1.5">
                    <span className="font-bold text-text-primary tracking-tight">
                        {order.symbol}
                    </span>
                    <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-panel-2 border border-border-muted text-text-secondary">
                        {order.stock.exchange || "NSE"}
                    </span>
                    {order.isAmo && (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-purple-500/15 text-purple-400 border border-purple-500/20">
                            AMO
                        </span>
                    )}
                </div>
                <p className="text-[11px] text-text-secondary truncate max-w-[140px] mt-0.5">
                    {order.stock.name || order.symbol}
                </p>
            </td>

            <td className="py-3 px-4">
                <div className="flex items-center gap-1.5">
                    <SideBadge side={order.side} variant="admin" />
                    <span className="text-[11px] font-medium text-text-secondary">
                        {order.orderType}
                    </span>
                </div>
                <span className="text-[10px] text-text-secondary block mt-0.5 font-medium">
                    {order.productType === "MIS" ? "Intraday (MIS)" : "Longterm (CNC)"}
                </span>
            </td>

            <td className="py-3 px-4">
                <div className="font-medium text-text-primary">
                    <span>{order.filledQuantity}</span>
                    <span className="text-text-secondary"> / {order.quantity} Qty</span>
                </div>
                <div className="text-[11px] text-text-secondary mt-0.5">
                    {order.price ? `₹${formatINR(order.price)}` : "Market"}
                    {order.averagePrice ? ` (avg ₹${formatINR(order.averagePrice)})` : ""}
                </div>
            </td>

            <td className="py-3 px-4">
                <span className="font-semibold text-text-primary">
                    ₹{formatINR(order.blockedMargin)}
                </span>
            </td>

            <td className="py-3 px-4">
                <StatusBadge status={order.status} variant="admin" />
                {isRejected && order.rejectionReason && (
                    <p
                        className="text-[10px] text-red/80 truncate max-w-[120px] mt-0.5"
                        title={order.rejectionReason}
                    >
                        {order.rejectionReason}
                    </p>
                )}
            </td>

            <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-end gap-1.5">
                    <button
                        type="button"
                        onClick={() => onInspect(order)}
                        className="px-2.5 py-1 rounded-lg border border-border-muted bg-panel-2 text-xs font-medium text-text-secondary hover:text-text-primary hover:border-primary-green transition-colors cursor-pointer"
                        title="Inspect full diagnostics"
                    >
                        Details
                    </button>

                    {isPending && (
                        <button
                            type="button"
                            onClick={() => onRequestCancel(order)}
                            className="px-2.5 py-1 rounded-lg border border-red/30 bg-red/10 text-xs font-semibold text-red hover:bg-red/20 transition-colors cursor-pointer"
                            title="Administrative Cancel"
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </td>
        </tr>
    );
};
