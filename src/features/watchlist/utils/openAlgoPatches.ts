import type { Bar } from "openalgo-charts";
import { registeredIndicators } from "openalgo-charts";
import type { Widget } from "openalgo-charts/widget";
import { registerCustomDrawingTools } from "./customDrawingTools";

function formatFyersVolume(val: number): string {
    if (!Number.isFinite(val)) return "";
    const abs = Math.abs(val);
    if (abs >= 1e9) return (val / 1e9).toFixed(2) + "B";
    if (abs >= 1e6) return (val / 1e6).toFixed(2) + "M";
    if (abs >= 1e3) return (val / 1e3).toFixed(2) + "K";
    return Math.round(val).toString();
}

let hasAppliedGlobalPatches = false;

/**
 * Registers custom drawing tools and formats the built-in Volume indicator legend/scale
 * once per application lifecycle.
 */
export function applyOpenAlgoGlobalPatches(): void {
    if (hasAppliedGlobalPatches) return;
    hasAppliedGlobalPatches = true;

    registerCustomDrawingTools();

    const volumeIndicatorDef = registeredIndicators().find((ind) => ind.id === "volume");
    if (volumeIndicatorDef) {
        volumeIndicatorDef.plots.forEach((plot) => {
            plot.priceFormat = {
                type: "custom",
                formatter: formatFyersVolume,
            };
        });
    }
}

applyOpenAlgoGlobalPatches();

/**
 * Uniform 2-decimal price formatter (0.00 format) for OpenAlgo price scales,
 * crosshairs, horizontal lines, and price badges.
 */
export function standardPriceFormatter(price: number): string {
    if (!Number.isFinite(price)) return "";
    return price.toFixed(2);
}

/**
 * Enforces 2-decimal price formatting on Pane 0 and compact K/M/B volume formatting
 * on Volume indicator panes.
 */
export function enforceChartPriceFormatters(widget: Widget | null): void {
    if (!widget || !widget.chart) return;
    try {
        const chartAny = widget.chart as unknown as {
            panes?: () => Array<{
                priceScale?: { setPriceFormatter: (fn: (v: number) => string) => void };
                scales?: () => Array<{ setPriceFormatter: (fn: (v: number) => string) => void }>;
            }>;
            indicators?: () => Array<{ indicatorId?: string; paneIndex?: number }>;
            primarySeries?: () => {
                priceScale?: () => { setPriceFormatter: (fn: (v: number) => string) => void };
            } | null;
        };

        const panes = chartAny.panes?.() || [];

        if (panes[0]?.priceScale) {
            panes[0].priceScale.setPriceFormatter(standardPriceFormatter);
            if (panes[0].scales) {
                for (const s of panes[0].scales()) {
                    s.setPriceFormatter(standardPriceFormatter);
                }
            }
        }
        chartAny.primarySeries?.()?.priceScale?.()?.setPriceFormatter(standardPriceFormatter);

        const indicators = chartAny.indicators?.() || [];
        for (const ind of indicators) {
            if (ind.indicatorId === "volume" && typeof ind.paneIndex === "number") {
                const volPane = panes[ind.paneIndex];
                if (volPane) {
                    volPane.priceScale?.setPriceFormatter(formatFyersVolume);
                    if (volPane.scales) {
                        for (const s of volPane.scales()) {
                            s.setPriceFormatter(formatFyersVolume);
                        }
                    }
                }
            }
        }
    } catch (e) {
        console.warn("[StockChart] Error enforcing chart price formatters:", e);
    }
}

/**
 * Synchronizes the Volume indicator's cached values and resting legend with live tick volume.
 */
export function syncVolumeIndicatorLegend(
    widget: Widget | null,
    liveBar: Bar | null,
    isHoveringPastBar: boolean
): void {
    if (!widget || !widget.chart || !liveBar) return;
    try {
        const chartAny = widget.chart as unknown as {
            indicators?: () => Array<{
                indicatorId?: string;
                _values?: { volume?: number[] };
                _barCount?: number;
                updateLegendValues?: (index?: number) => void;
            }>;
        };
        const indicators = chartAny.indicators?.() || [];
        for (const ind of indicators) {
            if (ind.indicatorId === "volume") {
                const count = ind._barCount || 0;
                const volArray = ind._values?.volume;
                if (Array.isArray(volArray) && volArray.length > 0) {
                    const targetIdx = count > 0 ? count - 1 : volArray.length - 1;
                    volArray[targetIdx] = liveBar.volume ?? 0;
                }
                if (!isHoveringPastBar && typeof ind.updateLegendValues === "function") {
                    ind.updateLegendValues();
                }
            }
        }
    } catch (err) {
        console.warn("[StockChart] Error syncing volume indicator legend:", err);
    }
}

interface DrawState {
    dpr: number;
    theme?: {
        background?: string;
        axisText?: string;
        axisLine?: string;
    };
    plotWidth: number;
    plotHeight: number;
}

interface ToggleOptions {
    count: number;
    collapsed: boolean;
    left: number;
    top: number;
    height: number;
}

interface TogglePrimitive {
    _options: ToggleOptions;
    _bounds: { x: number; y: number; width: number; height: number } | null;
    draw: (ctx: CanvasRenderingContext2D, state: DrawState) => void;
    setOptions: (opts: Partial<ToggleOptions>) => void;
}

function patchIndicatorToggleDraw(toggle: TogglePrimitive): void {
    if (!toggle) return;
    const proto = Object.getPrototypeOf(toggle) as {
        __isTradingViewDrawPatched?: boolean;
        draw?: (ctx: CanvasRenderingContext2D, state: DrawState) => void;
    };
    if (proto.__isTradingViewDrawPatched) return;

    proto.draw = function (this: TogglePrimitive, ctx: CanvasRenderingContext2D, state: DrawState) {
        this._bounds = null;
        const opts = this._options;
        const dpr = state.dpr || 1;
        const r = opts.height || 18;
        const count = opts.count ?? 0;

        if (count === 0 || state.plotWidth < 18 || opts.top < 0 || opts.top + r > state.plotHeight) {
            return;
        }

        const isCollapsed = Boolean(opts.collapsed);
        const showCount = isCollapsed && count > 1;
        const countText = String(count);

        ctx.save();
        ctx.font = `600 ${11 * dpr}px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, Ubuntu, sans-serif`;

        let buttonWidth = 20;
        if (showCount) {
            const textWidth = ctx.measureText(countText).width / dpr;
            buttonWidth = Math.max(30, Math.round(16 + textWidth + 6));
        }

        const a = Math.max(0, Math.min(opts.left, state.plotWidth - buttonWidth));
        const l = opts.top;

        this._bounds = { x: a, y: l, width: buttonWidth, height: r };

        const isLight =
            state.theme?.background &&
            (state.theme.background.toLowerCase() === "#ffffff" ||
                state.theme.background.toLowerCase().startsWith("rgb(255"));
        const bgColor = isLight ? "rgba(240, 243, 250, 0.95)" : "rgba(30, 34, 45, 0.9)";
        const borderColor = isLight ? "rgba(0, 0, 0, 0.15)" : "rgba(255, 255, 255, 0.16)";
        const fgColor = isLight ? "#131722" : "#d1d4dc";

        ctx.beginPath();
        const borderRadius = 3 * dpr;
        if (typeof ctx.roundRect === "function") {
            ctx.roundRect(a * dpr, l * dpr, buttonWidth * dpr, r * dpr, borderRadius);
        } else {
            ctx.rect(a * dpr, l * dpr, buttonWidth * dpr, r * dpr);
        }
        ctx.fillStyle = bgColor;
        ctx.fill();
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = Math.max(1, Math.round(dpr));
        ctx.stroke();

        const centerY = (l + r / 2) * dpr;
        const chevronCenterX = showCount ? (a + 8) * dpr : (a + buttonWidth / 2) * dpr;
        const d = 3.2 * dpr;

        ctx.beginPath();
        ctx.strokeStyle = fgColor;
        ctx.lineWidth = 1.4 * dpr;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        if (isCollapsed) {
            ctx.moveTo(chevronCenterX - d, centerY - d / 2);
            ctx.lineTo(chevronCenterX, centerY + d / 2);
            ctx.lineTo(chevronCenterX + d, centerY - d / 2);
        } else {
            ctx.moveTo(chevronCenterX - d, centerY + d / 2);
            ctx.lineTo(chevronCenterX, centerY - d / 2);
            ctx.lineTo(chevronCenterX + d, centerY + d / 2);
        }
        ctx.stroke();

        if (showCount) {
            ctx.fillStyle = fgColor;
            ctx.textBaseline = "middle";
            ctx.textAlign = "left";
            ctx.fillText(countText, (a + 15) * dpr, centerY);
        }

        ctx.restore();
    };

    proto.__isTradingViewDrawPatched = true;
}

/**
 * Configures TradingView-standard indicator legend layout and collapse toggle in Pane 0.
 */
export function configureTradingViewLegendLayout(
    widget: Widget | null,
    canTrade: boolean
): void {
    if (!widget || !widget.chart) return;
    try {
        const targetTopOffset = canTrade ? 80 : 34;
        const chartAny = widget.chart as unknown as {
            _indicatorLegendCollapsed?: boolean;
            _legends?: Array<{
                legend: {
                    options: () => { visible?: boolean; row?: number };
                    setOptions: (opts: { row?: number; top?: number; left?: number }) => void;
                    setSuppressed: (suppressed: boolean) => void;
                };
                paneIndex: number;
            }>;
            _studyLegends?: Set<unknown>;
            _primitives?: { _priceCornerIndex?: () => number };
            _primaryIndex?: () => number;
            removePrimitive?: (primitive: unknown) => void;
            _legendStack?: {
                _legendOffset: { top: number; left: number };
                _indicatorLegendRow: number;
                _indicatorLegendToggle: TogglePrimitive | null;
                _syncLegendOffsets: () => void;
                _restackLegends: () => void;
                __isTradingViewPatched?: boolean;
            };
        };

        const stack = chartAny._legendStack;
        if (!stack) return;

        stack._legendOffset.top = targetTopOffset;
        stack._legendOffset.left = 8;

        if (stack._indicatorLegendToggle) {
            patchIndicatorToggleDraw(stack._indicatorLegendToggle);
        }

        if (!stack.__isTradingViewPatched && typeof stack._restackLegends === "function") {
            const origRestack = stack._restackLegends.bind(stack);

            stack._restackLegends = function () {
                origRestack();

                if (this._indicatorLegendToggle) {
                    patchIndicatorToggleDraw(this._indicatorLegendToggle);
                }

                const isCollapsed = Boolean(chartAny._indicatorLegendCollapsed);
                const primaryPaneIdx =
                    chartAny._primitives?._priceCornerIndex?.() ??
                    chartAny._primaryIndex?.() ??
                    0;
                const legends = chartAny._legends || [];
                const studyLegends = chartAny._studyLegends || new Set();

                const primaryStudies: Array<{
                    legend: {
                        options: () => { visible?: boolean; row?: number };
                        setOptions: (opts: { row?: number }) => void;
                        setSuppressed: (suppressed: boolean) => void;
                    };
                }> = [];

                for (const item of legends) {
                    if (
                        studyLegends.has(item.legend) &&
                        item.paneIndex === primaryPaneIdx &&
                        item.legend.options().visible !== false
                    ) {
                        primaryStudies.push(item);
                    }
                }

                if (primaryStudies.length === 0) {
                    if (this._indicatorLegendToggle) {
                        try {
                            chartAny.removePrimitive?.(this._indicatorLegendToggle);
                        } catch {
                            // ignore
                        }
                        this._indicatorLegendToggle = null;
                    }
                    return;
                }

                primaryStudies.forEach((item, idx) => {
                    item.legend.setSuppressed(isCollapsed);
                    if (!isCollapsed) {
                        item.legend.setOptions({ row: idx });
                    }
                });

                this._indicatorLegendRow = isCollapsed ? 0 : primaryStudies.length;
                this._syncLegendOffsets();

                if (this._indicatorLegendToggle) {
                    this._indicatorLegendToggle.setOptions({
                        count: primaryStudies.length,
                        collapsed: isCollapsed,
                        left: this._legendOffset.left,
                        top: isCollapsed
                            ? this._legendOffset.top
                            : this._legendOffset.top + primaryStudies.length * 18,
                        height: 18,
                    });
                }
            };

            stack.__isTradingViewPatched = true;
        }

        stack._syncLegendOffsets();
        stack._restackLegends();
    } catch (err) {
        console.warn("[StockChart] Error configuring TradingView legend layout:", err);
    }
}
