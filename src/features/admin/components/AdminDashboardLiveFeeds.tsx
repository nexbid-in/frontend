import { Link } from "react-router-dom";
import { APP_ROUTES } from "@/constants/routes";
import { formatINR } from "@/utils";
import type {
    AdminDashboardRecentOrderDTO,
    AdminDashboardRecentTopupDTO,
} from "../types";

interface AdminDashboardLiveFeedsProps {
    recentOrders: AdminDashboardRecentOrderDTO[];
    recentTopups: AdminDashboardRecentTopupDTO[];
}

const ORDER_STATUS_BADGES: Record<string, string> = {
    EXECUTED: "bg-green/10 text-green",
    PENDING: "bg-amber-500/15 text-amber-400",
    CANCELLED: "bg-muted text-text-secondary",
    REJECTED: "bg-red/10 text-red",
};

const PAYMENT_STATUS_BADGES: Record<string, string> = {
    SUCCESS: "bg-green/10 text-green",
    PENDING: "bg-amber-500/15 text-amber-400",
    FAILED: "bg-red/10 text-red",
};

export function AdminDashboardLiveFeeds({
    recentOrders,
    recentTopups,
}: AdminDashboardLiveFeedsProps) {
    return (
        <section className="grid gap-6 lg:grid-cols-2">
            {/* Recent Paper Orders */}
            <article className="rounded-xl border border-border-muted bg-card overflow-hidden flex flex-col">
                <div className="p-5 border-b border-border-muted flex items-center justify-between">
                    <div>
                        <h2 className="text-sm font-semibold text-text-primary">
                            Recent Paper Orders
                        </h2>
                        <p className="text-xs text-text-secondary mt-0.5">
                            Latest order flow across the platform
                        </p>
                    </div>
                    <Link
                        to={APP_ROUTES.ADMIN.ORDERS}
                        className="text-xs font-medium text-primary-green hover:underline"
                    >
                        View all orders →
                    </Link>
                </div>

                {recentOrders.length === 0 ? (
                    <div className="p-8 text-center text-xs text-text-secondary">
                        No orders placed yet.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-border-muted text-[11px] font-medium text-text-secondary uppercase tracking-wider bg-panel-2/30">
                                    <th className="py-3 px-4">Trader</th>
                                    <th className="py-3 px-4">Instrument</th>
                                    <th className="py-3 px-4">Side</th>
                                    <th className="py-3 px-4 text-right">Qty</th>
                                    <th className="py-3 px-4 text-right">Price</th>
                                    <th className="py-3 px-4 text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-muted/60 text-xs">
                                {recentOrders.map((order) => (
                                    <tr
                                        key={order.id}
                                        className="hover:bg-panel-2/40 transition-colors"
                                    >
                                        <td className="py-3 px-4">
                                            <div className="text-text-primary font-medium truncate max-w-[130px]">
                                                {order.userName}
                                            </div>
                                            <div className="text-[10px] text-text-secondary font-mono">
                                                {order.userId}
                                            </div>
                                        </td>
                                        <td className="py-3 px-4">
                                            <div className="font-semibold text-text-primary">
                                                {order.symbol}
                                            </div>
                                            <div className="text-[10px] text-text-secondary">
                                                {order.productType} · {order.orderType}
                                            </div>
                                        </td>
                                        <td className="py-3 px-4">
                                            <span
                                                className={`font-semibold ${
                                                    order.side === "BUY"
                                                        ? "text-green"
                                                        : "text-red"
                                                }`}
                                            >
                                                {order.side}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-right text-text-primary">
                                            {order.quantity}
                                        </td>
                                        <td className="py-3 px-4 text-right text-text-primary">
                                            {order.price > 0 ? `₹${formatINR(order.price)}` : "MKT"}
                                        </td>
                                        <td className="py-3 px-4 text-right">
                                            <span
                                                className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${
                                                    ORDER_STATUS_BADGES[order.status] ??
                                                    "bg-muted text-text-secondary"
                                                }`}
                                            >
                                                {order.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </article>

            {/* Recent Real Top-Ups */}
            <article className="rounded-xl border border-border-muted bg-card overflow-hidden flex flex-col">
                <div className="p-5 border-b border-border-muted flex items-center justify-between">
                    <div>
                        <h2 className="text-sm font-semibold text-text-primary">
                            Recent Real Top-Ups
                        </h2>
                        <p className="text-xs text-text-secondary mt-0.5">
                            Latest Razorpay settlements & virtual margin credits
                        </p>
                    </div>
                    <Link
                        to={APP_ROUTES.ADMIN.FUNDS}
                        className="text-xs font-medium text-primary-green hover:underline"
                    >
                        View all payments →
                    </Link>
                </div>

                {recentTopups.length === 0 ? (
                    <div className="p-8 text-center text-xs text-text-secondary">
                        No payment top-ups recorded yet.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-border-muted text-[11px] font-medium text-text-secondary uppercase tracking-wider bg-panel-2/30">
                                    <th className="py-3 px-4">Trader</th>
                                    <th className="py-3 px-4 text-right">Real Paid</th>
                                    <th className="py-3 px-4 text-right">Virtual Credit</th>
                                    <th className="py-3 px-4 text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-muted/60 text-xs">
                                {recentTopups.map((topup) => (
                                    <tr
                                        key={topup.id}
                                        className="hover:bg-panel-2/40 transition-colors"
                                    >
                                        <td className="py-3 px-4">
                                            <div className="text-text-primary font-medium truncate max-w-[150px]">
                                                {topup.userName}
                                            </div>
                                            <div className="text-[10px] text-text-secondary font-mono">
                                                {topup.userId}
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 text-right font-semibold text-text-primary">
                                            ₹{formatINR(topup.realAmount)}
                                        </td>
                                        <td className="py-3 px-4 text-right text-green font-medium">
                                            +₹{formatINR(topup.virtualAmount)}
                                        </td>
                                        <td className="py-3 px-4 text-right">
                                            <span
                                                className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${
                                                    PAYMENT_STATUS_BADGES[topup.status] ??
                                                    "bg-muted text-text-secondary"
                                                }`}
                                            >
                                                {topup.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </article>
        </section>
    );
}
