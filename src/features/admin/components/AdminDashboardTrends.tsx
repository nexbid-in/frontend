import { useState } from "react";
import { formatINR } from "@/utils";
import type { AdminDashboardRange, AdminDashboardTrendPointDTO } from "../types";

interface AdminDashboardTrendsProps {
    trends: AdminDashboardTrendPointDTO[];
    range: AdminDashboardRange;
    onRangeChange: (range: AdminDashboardRange) => void;
    isLoading?: boolean;
}

type TradeMetricMode = "trades" | "turnover";
type RevenueChartMode = "daily" | "cumulative";

const RANGE_OPTIONS: { value: AdminDashboardRange; label: string }[] = [
    { value: "7d", label: "7D" },
    { value: "30d", label: "30D" },
    { value: "12m", label: "12M" },
];

const RANGE_DESCRIPTIONS: Record<AdminDashboardRange, string> = {
    "7d": "Last 7 days",
    "30d": "Last 30 days",
    "12m": "Last 12 months",
};

function formatCompactINR(value: number): string {
    if (value >= 1_00_00_000) return `₹${(value / 1_00_00_000).toFixed(1)}Cr`;
    if (value >= 1_00_000) return `₹${(value / 1_00_000).toFixed(1)}L`;
    if (value >= 1_000) return `₹${(value / 1_000).toFixed(1)}K`;
    return `₹${Math.round(value)}`;
}

function formatCompactCount(value: number): string {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
    return `${Math.round(value)}`;
}

/**
 * Generates a smooth SVG cubic-bezier path clamped to prevent overshoot on flat/zero segments.
 */
function buildSmoothLinePath(points: { x: number; y: number }[], baselineY: number): string {
    if (points.length === 0) return "";
    if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

    let path = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i];
        const p1 = points[i + 1];
        const dx = (p1.x - p0.x) * 0.42;
        const cp1x = p0.x + dx;
        const cp1y = Math.min(baselineY, p0.y);
        const cp2x = p1.x - dx;
        const cp2y = Math.min(baselineY, p1.y);
        path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return path;
}

export function AdminDashboardTrends({
    trends,
    range,
    onRangeChange,
    isLoading,
}: AdminDashboardTrendsProps) {
    const [tradeMetric, setTradeMetric] = useState<TradeMetricMode>("trades");
    const [revenueMode, setRevenueMode] = useState<RevenueChartMode>("daily");
    const [hoveredTradeIdx, setHoveredTradeIdx] = useState<number | null>(null);
    const [hoveredRevIdx, setHoveredRevIdx] = useState<number | null>(null);

    const totalRangeTrades = trends.reduce((acc, t) => acc + t.tradesCount, 0);
    const totalRangeTurnover = trends.reduce((acc, t) => acc + t.turnover, 0);
    const totalRangeRevenue = trends.reduce((acc, t) => acc + t.realRevenue, 0);

    // Peak trading day/month
    const peakTradePoint = trends.reduce<AdminDashboardTrendPointDTO | null>((best, curr) => {
        if (!best) return curr;
        const currVal = tradeMetric === "trades" ? curr.tradesCount : curr.turnover;
        const bestVal = tradeMetric === "trades" ? best.tradesCount : best.turnover;
        return currVal > bestVal ? curr : best;
    }, null);

    // Trades / Turnover chart scale
    const maxTradeValue = Math.max(
        ...trends.map((t) => (tradeMetric === "trades" ? t.tradesCount : t.turnover)),
        1
    );

    // Cumulative revenue series
    const revenueSeries = trends.reduce<
        Array<{ point: AdminDashboardTrendPointDTO; daily: number; cumulative: number }>
    >((acc, point) => {
        const prevCum = acc.length > 0 ? acc[acc.length - 1].cumulative : 0;
        acc.push({
            point,
            daily: point.realRevenue,
            cumulative: +(prevCum + point.realRevenue).toFixed(2),
        });
        return acc;
    }, []);

    const maxRevenueValue = Math.max(
        ...revenueSeries.map((r) => (revenueMode === "daily" ? r.daily : r.cumulative)),
        1
    );

    // SVG dimensions for Revenue chart
    const svgWidth = 520;
    const svgHeight = 190;
    const padTop = 16;
    const padBottom = 10;
    const baselineY = svgHeight - padBottom;
    const usableHeight = baselineY - padTop;

    const revPoints = revenueSeries.map((entry, idx) => {
        const val = revenueMode === "daily" ? entry.daily : entry.cumulative;
        const x =
            revenueSeries.length > 1
                ? (idx / (revenueSeries.length - 1)) * svgWidth
                : svgWidth / 2;
        const y = baselineY - (val / maxRevenueValue) * usableHeight;
        return { x, y, entry };
    });

    const linePath = buildSmoothLinePath(
        revPoints.map((p) => ({ x: p.x, y: p.y })),
        baselineY
    );
    const areaPath =
        revPoints.length > 0
            ? `${linePath} L ${revPoints[revPoints.length - 1].x.toFixed(1)} ${baselineY} L ${revPoints[0].x.toFixed(1)} ${baselineY} Z`
            : "";

    const labelStep = trends.length > 14 ? 5 : trends.length > 8 ? 2 : 1;
    const yTicks = [1, 0.66, 0.33, 0];

    return (
        <section className="grid gap-6 lg:grid-cols-2 isolate">
            {/* 1. Trading Activity & Volume Bar Chart */}
            <article className="rounded-xl border border-border-muted bg-card p-5 flex flex-col justify-between">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                    <div>
                        <h2 className="text-sm font-semibold text-text-primary">
                            Trading Activity & Volume
                        </h2>
                        <p className="text-xs text-text-secondary mt-0.5">
                            {totalRangeTrades.toLocaleString("en-IN")} trades · ₹
                            {formatINR(totalRangeTurnover)} turnover ({RANGE_DESCRIPTIONS[range]})
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Metric Switcher */}
                        <div className="inline-flex rounded-lg border border-border-muted bg-panel-2 p-0.5 text-[11px]">
                            <button
                                type="button"
                                onClick={() => setTradeMetric("trades")}
                                className={`px-2 py-1 rounded-md font-medium transition-colors ${
                                    tradeMetric === "trades"
                                        ? "bg-card text-text-primary shadow-sm"
                                        : "text-text-secondary hover:text-text-primary"
                                }`}
                            >
                                Trades
                            </button>
                            <button
                                type="button"
                                onClick={() => setTradeMetric("turnover")}
                                className={`px-2 py-1 rounded-md font-medium transition-colors ${
                                    tradeMetric === "turnover"
                                        ? "bg-card text-text-primary shadow-sm"
                                        : "text-text-secondary hover:text-text-primary"
                                }`}
                            >
                                Turnover
                            </button>
                        </div>

                        {/* Range Pills */}
                        <div className="inline-flex rounded-lg border border-border-muted bg-panel-2 p-0.5 text-[11px]">
                            {RANGE_OPTIONS.map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => onRangeChange(opt.value)}
                                    className={`px-2 py-1 rounded-md font-medium transition-colors ${
                                        range === opt.value
                                            ? "bg-primary-green text-black font-semibold"
                                            : "text-text-secondary hover:text-text-primary"
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {isLoading && trends.length === 0 ? (
                    <div className="h-56 rounded-lg bg-panel-2/60 animate-pulse" />
                ) : (
                    <>
                        <div className="relative flex gap-2">
                            {/* Y-Axis Scale */}
                            <div className="flex flex-col justify-between text-[10px] text-text-secondary py-1 pr-1 select-none text-right min-w-[38px] h-52">
                                {yTicks.map((ratio) => {
                                    const val = maxTradeValue * ratio;
                                    return (
                                        <span key={ratio}>
                                            {tradeMetric === "turnover"
                                                ? formatCompactINR(val)
                                                : formatCompactCount(val)}
                                        </span>
                                    );
                                })}
                            </div>

                            {/* Bars + Gridlines */}
                            <div
                                className="relative flex-1 h-52 flex items-end justify-between gap-1 pt-2 px-1 border-b border-border-muted/60"
                                onMouseLeave={() => setHoveredTradeIdx(null)}
                            >
                                {/* Horizontal Gridlines */}
                                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between py-2">
                                    {yTicks.slice(0, 3).map((ratio) => (
                                        <div
                                            key={ratio}
                                            className="w-full border-t border-dashed border-border-muted/40"
                                        />
                                    ))}
                                    <div />
                                </div>

                                {trends.map((point, idx) => {
                                    const metricVal =
                                        tradeMetric === "trades"
                                            ? point.tradesCount
                                            : point.turnover;
                                    const heightPct =
                                        metricVal > 0
                                            ? Math.max((metricVal / maxTradeValue) * 100, 4)
                                            : 1.5;
                                    const isHovered = hoveredTradeIdx === idx;
                                    const isLatest = idx === trends.length - 1;
                                    const isDimmed =
                                        hoveredTradeIdx !== null && !isHovered;

                                    const alignRight = idx > trends.length * 0.65;
                                    const alignLeft = idx < trends.length * 0.25;

                                    return (
                                        <div
                                            key={point.dateKey}
                                            onMouseEnter={() => setHoveredTradeIdx(idx)}
                                            className="relative flex-1 h-full flex items-end cursor-pointer group"
                                        >
                                            {/* Hover Highlight Column */}
                                            {isHovered && (
                                                <div className="pointer-events-none absolute inset-y-0 inset-x-0 bg-white/[0.03] rounded-t" />
                                            )}

                                            <div
                                                style={{ height: `${heightPct}%` }}
                                                className={`relative z-10 w-full rounded-t transition-all duration-150 ${
                                                    metricVal === 0
                                                        ? "bg-muted/30"
                                                        : isHovered
                                                          ? "bg-primary-green shadow-[0_0_12px_rgba(16,185,129,0.35)]"
                                                          : isLatest
                                                            ? "bg-primary-green/85"
                                                            : "bg-emerald-500/35"
                                                } ${isDimmed ? "opacity-45" : "opacity-100"}`}
                                            />

                                            {isHovered && (
                                                <div
                                                    className={`pointer-events-none absolute bottom-full mb-2 z-30 whitespace-nowrap rounded-lg border border-border-muted bg-panel-2/95 backdrop-blur-sm px-2.5 py-1.5 text-[11px] text-text-primary shadow-xl ${
                                                        alignRight
                                                            ? "right-0"
                                                            : alignLeft
                                                              ? "left-0"
                                                              : "left-1/2 -translate-x-1/2"
                                                    }`}
                                                >
                                                    <div className="font-semibold text-text-primary">
                                                        {point.label}
                                                    </div>
                                                    <div className="text-text-secondary mt-0.5">
                                                        Trades:{" "}
                                                        <span className="text-text-primary font-medium">
                                                            {point.tradesCount.toLocaleString("en-IN")}
                                                        </span>
                                                    </div>
                                                    <div className="text-text-secondary">
                                                        Turnover:{" "}
                                                        <span className="text-primary-green font-medium">
                                                            ₹{formatINR(point.turnover)}
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* X-Axis Labels + Footer */}
                        <div className="pl-11">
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
                            {peakTradePoint && totalRangeTrades > 0 && (
                                <div className="mt-3 pt-2.5 border-t border-border-muted/50 flex items-center justify-between text-[11px] text-text-secondary">
                                    <span>
                                        Peak:{" "}
                                        <span className="text-text-primary font-medium">
                                            {peakTradePoint.label}
                                        </span>
                                    </span>
                                    <span className="font-medium text-text-primary">
                                        {tradeMetric === "trades"
                                            ? `${peakTradePoint.tradesCount.toLocaleString("en-IN")} trades`
                                            : `₹${formatINR(peakTradePoint.turnover)}`}
                                    </span>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </article>

            {/* 2. Real Revenue Trend Area Chart */}
            <article className="rounded-xl border border-border-muted bg-card p-5 flex flex-col justify-between">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                    <div>
                        <h2 className="text-sm font-semibold text-text-primary">
                            Real Revenue Trend
                        </h2>
                        <p className="text-xs text-text-secondary mt-0.5">
                            ₹{formatINR(totalRangeRevenue)} Razorpay settled ({RANGE_DESCRIPTIONS[range]})
                        </p>
                    </div>

                    <div className="inline-flex rounded-lg border border-border-muted bg-panel-2 p-0.5 text-[11px]">
                        <button
                            type="button"
                            onClick={() => setRevenueMode("daily")}
                            className={`px-2 py-1 rounded-md font-medium transition-colors ${
                                revenueMode === "daily"
                                    ? "bg-card text-text-primary shadow-sm"
                                    : "text-text-secondary hover:text-text-primary"
                            }`}
                        >
                            Daily
                        </button>
                        <button
                            type="button"
                            onClick={() => setRevenueMode("cumulative")}
                            className={`px-2 py-1 rounded-md font-medium transition-colors ${
                                revenueMode === "cumulative"
                                    ? "bg-card text-text-primary shadow-sm"
                                    : "text-text-secondary hover:text-text-primary"
                            }`}
                        >
                            Cumulative
                        </button>
                    </div>
                </div>

                {isLoading && trends.length === 0 ? (
                    <div className="h-56 rounded-lg bg-panel-2/60 animate-pulse" />
                ) : (
                    <>
                        <div className="relative flex gap-2">
                            {/* Y-Axis Scale */}
                            <div className="flex flex-col justify-between text-[10px] text-text-secondary py-1 pr-1 select-none text-right min-w-[44px] h-52">
                                {yTicks.map((ratio) => (
                                    <span key={ratio}>
                                        {formatCompactINR(maxRevenueValue * ratio)}
                                    </span>
                                ))}
                            </div>

                            {/* Interactive SVG Area + Crosshair */}
                            <div
                                className="relative flex-1 h-52"
                                onMouseLeave={() => setHoveredRevIdx(null)}
                            >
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
                                            <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
                                            <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
                                        </linearGradient>
                                    </defs>

                                    {[0, 0.33, 0.66, 1].map((ratio) => {
                                        const y = baselineY - ratio * usableHeight;
                                        return (
                                            <line
                                                key={ratio}
                                                x1="0"
                                                y1={y}
                                                x2={svgWidth}
                                                y2={y}
                                                stroke="rgba(255,255,255,0.06)"
                                                strokeDasharray={ratio === 0 ? undefined : "4"}
                                            />
                                        );
                                    })}

                                    {areaPath && (
                                        <path d={areaPath} fill="url(#adminRevenueGradient)" />
                                    )}
                                    {linePath && (
                                        <path
                                            d={linePath}
                                            fill="none"
                                            stroke="#10B981"
                                            strokeWidth="2.4"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    )}

                                    {/* Crosshair & Active Point */}
                                    {hoveredRevIdx !== null && revPoints[hoveredRevIdx] && (
                                        <line
                                            x1={revPoints[hoveredRevIdx].x}
                                            y1={padTop}
                                            x2={revPoints[hoveredRevIdx].x}
                                            y2={baselineY}
                                            stroke="rgba(16,185,129,0.45)"
                                            strokeWidth="1.2"
                                            strokeDasharray="3"
                                        />
                                    )}
                                </svg>

                                {/* Data Point Dots (HTML overlay so circles stay round regardless of SVG aspect ratio) */}
                                {revPoints.map((pt, idx) => {
                                    const leftPct = (pt.x / svgWidth) * 100;
                                    const topPct = (pt.y / svgHeight) * 100;
                                    const isHovered = hoveredRevIdx === idx;
                                    const showDot =
                                        isHovered || (revenueMode === "daily" && pt.entry.daily > 0);

                                    if (!showDot) return null;

                                    return (
                                        <div
                                            key={pt.entry.point.dateKey}
                                            style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                                            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all ${
                                                isHovered
                                                    ? "w-3 h-3 bg-primary-green ring-4 ring-primary-green/25 z-20"
                                                    : "w-1.5 h-1.5 bg-primary-green/90 z-10"
                                            }`}
                                        />
                                    );
                                })}

                                {/* Invisible Hover Columns for Smooth Scrubbing */}
                                <div className="absolute inset-0 flex">
                                    {revPoints.map((pt, idx) => (
                                        <div
                                            key={pt.entry.point.dateKey}
                                            onMouseEnter={() => setHoveredRevIdx(idx)}
                                            className="flex-1 h-full cursor-crosshair"
                                        />
                                    ))}
                                </div>

                                {/* Floating Tooltip */}
                                {hoveredRevIdx !== null && revPoints[hoveredRevIdx] && (
                                    <div
                                        style={{
                                            left: `${(revPoints[hoveredRevIdx].x / svgWidth) * 100}%`,
                                        }}
                                        className={`pointer-events-none absolute top-2 z-30 whitespace-nowrap rounded-lg border border-border-muted bg-panel-2/95 backdrop-blur-sm px-2.5 py-1.5 text-[11px] text-text-primary shadow-xl ${
                                            hoveredRevIdx > revPoints.length * 0.65
                                                ? "-translate-x-full"
                                                : hoveredRevIdx < revPoints.length * 0.25
                                                  ? "translate-x-0"
                                                  : "-translate-x-1/2"
                                        }`}
                                    >
                                        <div className="font-semibold text-text-primary">
                                            {revPoints[hoveredRevIdx].entry.point.label}
                                        </div>
                                        <div className="text-text-secondary mt-0.5">
                                            Daily:{" "}
                                            <span className="text-green font-medium">
                                                ₹{formatINR(revPoints[hoveredRevIdx].entry.daily)}
                                            </span>
                                        </div>
                                        <div className="text-text-secondary">
                                            Cumulative:{" "}
                                            <span className="text-text-primary font-medium">
                                                ₹{formatINR(revPoints[hoveredRevIdx].entry.cumulative)}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* X-Axis Labels + Footer */}
                        <div className="pl-12">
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
                            <div className="mt-3 pt-2.5 border-t border-border-muted/50 flex items-center justify-between text-[11px] text-text-secondary">
                                <span>
                                    Mode:{" "}
                                    <span className="text-text-primary font-medium">
                                        {revenueMode === "daily" ? "Daily Settled" : "Cumulative Growth"}
                                    </span>
                                </span>
                                <span className="font-medium text-green">
                                    Total: ₹{formatINR(totalRangeRevenue)}
                                </span>
                            </div>
                        </div>
                    </>
                )}
            </article>
        </section>
    );
}
