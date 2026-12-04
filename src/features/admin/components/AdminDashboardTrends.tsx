import { formatINR } from "@/utils";
import type { AdminDashboardRange, AdminDashboardTrendPointDTO } from "../types";

interface AdminDashboardTrendsProps {
    trends: AdminDashboardTrendPointDTO[];
    range: AdminDashboardRange;
    onRangeChange: (range: AdminDashboardRange) => void;
    isLoading?: boolean;
}

const RANGE_LABELS: Record<AdminDashboardRange, string> = {
    "7d": "Last 7 days",
    "30d": "Last 30 days",
    "12m": "Last 12 months",
};

export function AdminDashboardTrends({
    trends,
    range,
    onRangeChange,
    isLoading,
}: AdminDashboardTrendsProps) {
    const maxTrades = Math.max(...trends.map((t) => t.tradesCount), 1);
    const maxRevenue = Math.max(...trends.map((t) => t.realRevenue), 1);
    const totalRangeTrades = trends.reduce((acc, t) => acc + t.tradesCount, 0);
    const totalRangeTurnover = trends.reduce((acc, t) => acc + t.turnover, 0);
    const totalRangeRevenue = trends.reduce((acc, t) => acc + t.realRevenue, 0);

    // Build SVG coordinates for the Revenue area/line chart (viewBox 0..400 x 0..140)
    const svgWidth = 400;
    const svgHeight = 140;
    const padY = 14;
    const usableHeight = svgHeight - padY * 2;
    const points = trends.map((point, index) => {
        const x =
            trends.length > 1 ? (index / (trends.length - 1)) * svgWidth : svgWidth / 2;
        const y =
            svgHeight -
            padY -
            (point.realRevenue / maxRevenue) * usableHeight;
        return { x, y, point };
    });

    const linePath =
        points.length > 0
            ? points
                  .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                  .join(" ")
            : "";

    const areaPath =
        points.length > 0
            ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${svgHeight} L ${points[0].x.toFixed(1)} ${svgHeight} Z`
            : "";

    // Pick evenly spaced x-axis labels so 30d doesn't crowd
    const labelStep = trends.length > 14 ? 5 : trends.length > 8 ? 2 : 1;

    return (
        <section className="grid gap-6 lg:grid-cols-2">
            {/* Trades Executed Bar Chart */}
            <article className="rounded-xl border border-border-muted bg-card p-5 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                        <h2 className="text-sm font-semibold text-text-primary">
                            Trading Activity & Volume
                        </h2>
                        <p className="text-xs text-text-secondary mt-0.5">
                            {totalRangeTrades.toLocaleString("en-IN")} trades · ₹
                            {formatINR(totalRangeTurnover)} turnover ({RANGE_LABELS[range]})
                        </p>
                    </div>
                    <select
                        value={range}
                        onChange={(e) => onRangeChange(e.target.value as AdminDashboardRange)}
                        aria-label="Select dashboard trend range"
                        className="bg-panel-2 border border-border-muted rounded-lg px-2.5 py-1 text-xs text-text-secondary focus:outline-none focus:border-primary-green cursor-pointer"
                    >
                        <option value="7d">Last 7 days</option>
                        <option value="30d">Last 30 days</option>
                        <option value="12m">Last 12 months</option>
                    </select>
                </div>

                {isLoading && trends.length === 0 ? (
                    <div className="h-56 rounded-lg bg-panel-2/60 animate-pulse" />
                ) : (
                    <>
                        <div className="h-52 flex items-end justify-between gap-1.5 pt-6 px-1 border-b border-border-muted/60">
                            {trends.map((point, idx) => {
                                const heightPct =
                                    point.tradesCount > 0
                                        ? Math.max((point.tradesCount / maxTrades) * 100, 6)
                                        : 2;
                                const isLatest = idx === trends.length - 1;

                                return (
                                    <div
                                        key={point.dateKey}
                                        className="group relative flex-1 h-full flex items-end"
                                    >
                                        <div
                                            style={{ height: `${heightPct}%` }}
                                            className={`w-full rounded-t transition-colors ${
                                                point.tradesCount === 0
                                                    ? "bg-muted/30"
                                                    : isLatest
                                                      ? "bg-primary-green"
                                                      : "bg-muted/60 group-hover:bg-primary-green/75"
                                            }`}
                                        />
                                        <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-20 whitespace-nowrap rounded-md border border-border-muted bg-panel-2 px-2 py-1 text-[10px] text-text-primary shadow-lg">
                                            <div className="font-semibold">{point.label}</div>
                                            <div className="text-text-secondary">
                                                {point.tradesCount} trades · ₹{formatINR(point.turnover)}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="flex justify-between text-[10px] text-text-secondary pt-2 px-1">
                            {trends.map((point, idx) => (
                                <span
                                    key={point.dateKey}
                                    className={
                                        idx % labelStep === 0 || idx === trends.length - 1
                                            ? "opacity-100"
                                            : "opacity-0 select-none hidden sm:inline"
                                    }
                                >
                                    {idx % labelStep === 0 || idx === trends.length - 1
                                        ? point.label
                                        : ""}
                                </span>
                            ))}
                        </div>
                    </>
                )}
            </article>

            {/* Real Revenue Trend Area Chart */}
            <article className="rounded-xl border border-border-muted bg-card p-5 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                        <h2 className="text-sm font-semibold text-text-primary">
                            Real Revenue Trend
                        </h2>
                        <p className="text-xs text-text-secondary mt-0.5">
                            ₹{formatINR(totalRangeRevenue)} settled INR ({RANGE_LABELS[range]})
                        </p>
                    </div>
                    <span className="text-xs font-medium text-green bg-green/10 px-2.5 py-1 rounded-lg border border-green/20">
                        Razorpay Settled
                    </span>
                </div>

                {isLoading && trends.length === 0 ? (
                    <div className="h-56 rounded-lg bg-panel-2/60 animate-pulse" />
                ) : (
                    <>
                        <div className="relative h-52 w-full">
                            <svg
                                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                                className="w-full h-full overflow-visible"
                                preserveAspectRatio="none"
                            >
                                <defs>
                                    <linearGradient
                                        id="adminRevenueGradient"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop offset="0%" stopColor="#10B981" stopOpacity="0.32" />
                                        <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                                    </linearGradient>
                                </defs>
                                <line
                                    x1="0"
                                    y1={svgHeight * 0.25}
                                    x2={svgWidth}
                                    y2={svgHeight * 0.25}
                                    stroke="rgba(255,255,255,0.06)"
                                    strokeDasharray="4"
                                />
                                <line
                                    x1="0"
                                    y1={svgHeight * 0.55}
                                    x2={svgWidth}
                                    y2={svgHeight * 0.55}
                                    stroke="rgba(255,255,255,0.06)"
                                    strokeDasharray="4"
                                />
                                <line
                                    x1="0"
                                    y1={svgHeight * 0.85}
                                    x2={svgWidth}
                                    y2={svgHeight * 0.85}
                                    stroke="rgba(255,255,255,0.06)"
                                    strokeDasharray="4"
                                />

                                {areaPath && (
                                    <path d={areaPath} fill="url(#adminRevenueGradient)" />
                                )}
                                {linePath && (
                                    <path
                                        d={linePath}
                                        fill="none"
                                        stroke="#10B981"
                                        strokeWidth="2.2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                )}
                            </svg>
                        </div>

                        <div className="flex justify-between text-[10px] text-text-secondary pt-2 px-1 border-t border-border-muted/60">
                            {trends.map((point, idx) => (
                                <span
                                    key={point.dateKey}
                                    className={
                                        idx % labelStep === 0 || idx === trends.length - 1
                                            ? "opacity-100"
                                            : "opacity-0 select-none hidden sm:inline"
                                    }
                                >
                                    {idx % labelStep === 0 || idx === trends.length - 1
                                        ? point.label
                                        : ""}
                                </span>
                            ))}
                        </div>
                    </>
                )}
            </article>
        </section>
    );
}
