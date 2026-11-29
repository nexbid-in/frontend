import type {
    DataFeed,
    BarsRequest,
    Bar,
    UnsubscribeFn,
    SymbolSearchRequest,
    SymbolMatch,
    LiveBarMeta,
} from "openalgo-charts";
import { env } from "@/config/env";
import { marketService } from "./marketService";
import { stockService } from "./stockService";
import { marketWebSocketService, type MarketTick } from "./marketWebSocketService";

export type TickListener = (
    price: number,
    change: number,
    changePercent: number,
    ticker?: string
) => void;

interface ActiveSubscription {
    id: string;
    symbol: string;
    intervalSec: number;
    onBar: (bar: Bar, meta?: LiveBarMeta) => void;
    currentBar: Bar | null;
    startDayVolume?: number;
    unsubWs?: () => void;
}

interface IntervalConfig {
    resolution: string;
    seconds: number;
    lookbackMs: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const DEFAULT_INTERVAL_CONFIG: IntervalConfig = {
    resolution: "15",
    seconds: 900,
    lookbackMs: 60 * DAY_MS,
};

const INTERVAL_1M: IntervalConfig = { resolution: "1", seconds: 60, lookbackMs: 5 * DAY_MS };
const INTERVAL_5M: IntervalConfig = { resolution: "5", seconds: 300, lookbackMs: 20 * DAY_MS };
const INTERVAL_15M: IntervalConfig = DEFAULT_INTERVAL_CONFIG;
const INTERVAL_30M: IntervalConfig = { resolution: "30", seconds: 1800, lookbackMs: 90 * DAY_MS };
const INTERVAL_1H: IntervalConfig = { resolution: "60", seconds: 3600, lookbackMs: 180 * DAY_MS };
const INTERVAL_1D: IntervalConfig = { resolution: "D", seconds: 86400, lookbackMs: 365 * 2 * DAY_MS };
const INTERVAL_1W: IntervalConfig = { resolution: "W", seconds: 86400 * 7, lookbackMs: 365 * 5 * DAY_MS };
const INTERVAL_1MO: IntervalConfig = { resolution: "M", seconds: 86400 * 30, lookbackMs: 60 * DAY_MS };

const INTERVAL_CONFIG_MAP: Record<string, IntervalConfig> = {
    "1m": INTERVAL_1M,
    "1": INTERVAL_1M,
    "5m": INTERVAL_5M,
    "5": INTERVAL_5M,
    "15m": INTERVAL_15M,
    "15": INTERVAL_15M,
    "30m": INTERVAL_30M,
    "30": INTERVAL_30M,
    "1h": INTERVAL_1H,
    "60m": INTERVAL_1H,
    "60": INTERVAL_1H,
    "1d": INTERVAL_1D,
    "d": INTERVAL_1D,
    "1w": INTERVAL_1W,
    "w": INTERVAL_1W,
    "1mo": INTERVAL_1MO,
    "m": INTERVAL_1MO,
};

function getIntervalConfig(interval: string): IntervalConfig {
    return INTERVAL_CONFIG_MAP[interval.toLowerCase().trim()] ?? DEFAULT_INTERVAL_CONFIG;
}

function normalizeAndDedupeBars(bars: Bar[]): Bar[] {
    const sorted = [...bars].sort((a, b) => a.time - b.time);
    const uniqueBars: Bar[] = [];

    for (const bar of sorted) {
        if (uniqueBars.length > 0 && uniqueBars[uniqueBars.length - 1].time === bar.time) {
            uniqueBars[uniqueBars.length - 1] = bar;
        } else {
            uniqueBars.push(bar);
        }
    }

    return uniqueBars;
}

export function isIndianMarketOpen(timestampMs: number = Date.now()): boolean {
    const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(timestampMs + IST_OFFSET_MS);

    const day = istDate.getUTCDay(); // 0 is Sunday, 6 is Saturday
    if (day === 0 || day === 6) {
        return false;
    }

    const minuteOfDay = istDate.getUTCHours() * 60 + istDate.getUTCMinutes();

    // 09:15 AM IST (555) to 03:30 PM IST (930)
    return minuteOfDay >= 555 && minuteOfDay <= 930;
}

const DEFAULT_POPULAR_SYMBOLS: SymbolMatch[] = [
    { symbol: "RELIANCE", exchange: "NSE", name: "Reliance Industries", assetClass: "Stock" },
    { symbol: "TCS", exchange: "NSE", name: "Tata Consultancy Services", assetClass: "Stock" },
    { symbol: "INFY", exchange: "NSE", name: "Infosys Limited", assetClass: "Stock" },
    { symbol: "HDFCBANK", exchange: "NSE", name: "HDFC Bank Limited", assetClass: "Stock" },
    { symbol: "TATAMOTORS", exchange: "NSE", name: "Tata Motors Limited", assetClass: "Stock" },
    { symbol: "TATASTEEL", exchange: "NSE", name: "Tata Steel Limited", assetClass: "Stock" },
    { symbol: "NIFTY 50", exchange: "NSE", name: "Nifty 50 Index", assetClass: "Index" },
    { symbol: "BANKNIFTY", exchange: "NSE", name: "Nifty Bank Index", assetClass: "Index" },
];

export type BarListener = (bar: Bar) => void;

export interface DataFeedStatus {
    isLoading: boolean;
    symbol: string;
    interval: string;
    error: string | null;
    barCount?: number;
    isStale?: boolean;
}

export type StatusListener = (status: DataFeedStatus) => void;

/**
 * Production-ready OpenAlgo Charts DataFeed implementation for Nexbid.
 * - Fetches historical OHLCV data from Nexbid Backend REST API
 * - Normalizes timestamps to UTC seconds integer standard
 * - Handles live tick streaming & candle forming over WebSocket
 * - Integrates native Symbol Search against Nexbid's stock database
 * - Broadcasts loading and error lifecycle events for smooth UI fallback
 * - Retains in-memory Stale-While-Revalidate cache to survive upstream drops
 */
export class NexbidOpenAlgoDataFeed implements DataFeed {
    private isDestroyed = false;
    private subscribers = new Map<string, ActiveSubscription>();
    private memoryCache = new Map<string, { bars: Bar[]; timestamp: number }>();
    private onTickCallback?: TickListener;
    private onBarListener?: BarListener;
    private onStatusListener?: StatusListener;
    private activeRequestId = 0;
    private nextSubscriptionId = 0;

    constructor(onTick?: TickListener) {
        this.onTickCallback = onTick;
    }

    public setOnTickCallback(cb?: TickListener): void {
        this.onTickCallback = cb;
    }

    public setOnBarListener(cb?: BarListener): void {
        this.onBarListener = cb;
    }

    public setOnStatusListener(cb?: StatusListener): void {
        this.onStatusListener = cb;
    }

    /**
     * Clear cached historical bars to force fresh fetch on manual user retry
     */
    public clearCache(symbol?: string): void {
        if (symbol) {
            const sym = symbol.toUpperCase().trim();
            for (const key of this.memoryCache.keys()) {
                if (key.startsWith(`${sym}_`)) {
                    this.memoryCache.delete(key);
                }
            }
        } else {
            this.memoryCache.clear();
        }
    }

    private serveCachedBars(
        cacheKey: string,
        symbol: string,
        interval: string,
        isStale: boolean
    ): Bar[] | null {
        const entry = this.memoryCache.get(cacheKey);
        if (!entry || entry.bars.length === 0) return null;

        const lastBar = entry.bars[entry.bars.length - 1];
        this.onBarListener?.({ ...lastBar });
        this.onStatusListener?.({
            isLoading: false,
            symbol,
            interval,
            error: null,
            barCount: entry.bars.length,
            isStale,
        });
        return entry.bars;
    }

    /**
     * Historical Bars Loader contract required by OpenAlgo Charts.
     */
    async getBars(req: BarsRequest): Promise<Bar[]> {
        const symbol = req.symbol.toUpperCase().trim();
        const { resolution, seconds: intervalSec, lookbackMs } = getIntervalConfig(req.interval);

        const requestId = ++this.activeRequestId;
        const isPagination = typeof (req as { before?: number }).before === "number";
        const cacheKey = `${symbol}_${resolution}`;
        const cached = this.memoryCache.get(cacheKey);
        const hasExistingBars = Boolean(cached && cached.bars.length > 0);
        const cacheAgeMs = cached ? Date.now() - cached.timestamp : Infinity;

        if (hasExistingBars && cacheAgeMs < 30_000 && !isPagination) {
            return this.serveCachedBars(cacheKey, symbol, req.interval, false) ?? [];
        }

        if (!hasExistingBars && !isPagination) {
            this.onStatusListener?.({
                isLoading: true,
                symbol,
                interval: req.interval,
                error: null,
            });
        }

        const nowMs = Date.now();
        const alignedNowMs = Math.floor(nowMs / (intervalSec * 1000)) * (intervalSec * 1000);
        const targetToMs =
            typeof req.to === "number" && req.to > 0 ? req.to * 1000 : alignedNowMs;

        let targetFromMs: number;
        if (isPagination) {
            targetFromMs =
                typeof req.from === "number" && req.from > 0 && req.from * 1000 < targetToMs
                    ? req.from * 1000
                    : targetToMs - lookbackMs;
        } else if (cached && cached.bars.length > 20) {
            const lastBarMs = cached.bars[cached.bars.length - 1].time * 1000;
            const overlapMs = intervalSec * 2 * 1000;
            targetFromMs = Math.max(lastBarMs - overlapMs, targetToMs - lookbackMs);
        } else {
            const requestedFromMs =
                typeof req.from === "number" && req.from > 0 ? req.from * 1000 : null;
            const fullLookbackFromMs = targetToMs - lookbackMs;
            targetFromMs = requestedFromMs
                ? Math.min(requestedFromMs, fullLookbackFromMs)
                : fullLookbackFromMs;
        }

        try {
            const rawCandles = await marketService.getHistoricalCandles({
                symbol,
                resolution,
                from: targetFromMs,
                to: targetToMs,
            });

            if (requestId !== this.activeRequestId) {
                return [];
            }

            if (rawCandles && rawCandles.length > 0) {
                const uniqueBars = normalizeAndDedupeBars(
                    rawCandles.map((c) => ({
                        time: c.timestamp > 1e11 ? Math.floor(c.timestamp / 1000) : c.timestamp,
                        open: Number(c.open),
                        high: Number(c.high),
                        low: Number(c.low),
                        close: Number(c.close),
                        volume: typeof c.volume === "number" ? Number(c.volume) : undefined,
                    }))
                );

                if (uniqueBars.length > 0) {
                    const lastBar = uniqueBars[uniqueBars.length - 1];
                    this.onBarListener?.({ ...lastBar });

                    for (const sub of this.subscribers.values()) {
                        if (sub.symbol === symbol) {
                            sub.currentBar = { ...lastBar };
                        }
                    }

                    const existing = this.memoryCache.get(cacheKey);
                    const resultBars =
                        existing && existing.bars.length > 0
                            ? normalizeAndDedupeBars([...existing.bars, ...uniqueBars])
                            : uniqueBars;

                    this.memoryCache.set(cacheKey, { bars: resultBars, timestamp: Date.now() });

                    this.onStatusListener?.({
                        isLoading: false,
                        symbol,
                        interval: req.interval,
                        error: null,
                        barCount: uniqueBars.length,
                        isStale: false,
                    });

                    return resultBars;
                }
            }

            const staleBars = this.serveCachedBars(cacheKey, symbol, req.interval, true);
            if (staleBars) {
                console.warn(
                    `[NexbidOpenAlgoDataFeed] Upstream returned 0 candles for ${symbol}; serving resilient cached candles`
                );
                return staleBars;
            }

            this.onStatusListener?.({
                isLoading: false,
                symbol,
                interval: req.interval,
                error: null,
                barCount: 0,
                isStale: false,
            });
            return [];
        } catch (err) {
            if (requestId !== this.activeRequestId) {
                return [];
            }

            console.warn(`[NexbidOpenAlgoDataFeed] Error fetching history for ${symbol}:`, err);

            if (isPagination) {
                this.onStatusListener?.({
                    isLoading: false,
                    symbol,
                    interval: req.interval,
                    error: null,
                });
                return [];
            }

            const staleBars = this.serveCachedBars(cacheKey, symbol, req.interval, true);
            if (staleBars) {
                console.warn(
                    `[NexbidOpenAlgoDataFeed] Upstream unreachable for ${symbol}; serving resilient cached candles`
                );
                return staleBars;
            }

            const errMsg =
                err && typeof err === "object" && "message" in err && typeof (err as Error).message === "string"
                    ? (err as Error).message
                    : "Market data feed is temporarily unavailable. Please retry shortly.";

            this.onStatusListener?.({
                isLoading: false,
                symbol,
                interval: req.interval,
                error: errMsg,
                barCount: 0,
                isStale: false,
            });
            return [];
        }
    }

    /**
     * Real-time Bar Streaming subscription contract required by OpenAlgo Charts.
     */
    subscribeBars(
        req: BarsRequest,
        onBar: (bar: Bar, meta?: LiveBarMeta) => void
    ): UnsubscribeFn {
        const symbol = req.symbol.toUpperCase().trim();
        const { resolution, seconds: intervalSec } = getIntervalConfig(req.interval);
        const subId = `sub_${++this.nextSubscriptionId}`;

        // Attempt to pre-seed currentBar from cached historical bars if already loaded
        const cacheKey = `${symbol}_${resolution}`;
        const cached = this.memoryCache.get(cacheKey);
        const initialBar = cached && cached.bars.length > 0
            ? { ...cached.bars[cached.bars.length - 1] }
            : null;

        const subscription: ActiveSubscription = {
            id: subId,
            symbol,
            intervalSec,
            onBar,
            currentBar: initialBar,
        };

        // Subscribe to live ticks from shared reference-counted market WebSocket service
        subscription.unsubWs = marketWebSocketService.subscribe(symbol, (tick) => {
            this.handleLiveTick(tick);
        });

        this.subscribers.set(subId, subscription);

        return () => {
            subscription.unsubWs?.();
            this.subscribers.delete(subId);
        };
    }

    /**
     * Symbol Search provider contract invoked by OpenAlgo Charts Widget topbar.
     */
    async searchSymbols(request: SymbolSearchRequest): Promise<SymbolMatch[]> {
        const query = (request.query || "").trim().toUpperCase();

        try {
            const stocks = await stockService.searchStocks(query, 20);
            if (stocks && stocks.length > 0) {
                return stocks.map((s) => ({
                    symbol: s.symbol,
                    exchange: s.exchange || "NSE",
                    name: s.name,
                    assetClass: s.type === "INDEX" ? "Index" : "Stock",
                }));
            }
        } catch (err) {
            console.warn("[NexbidOpenAlgoDataFeed] searchStocks error:", err);
        }

        if (!query) {
            return DEFAULT_POPULAR_SYMBOLS;
        }

        return DEFAULT_POPULAR_SYMBOLS.filter(
            (s) => s.symbol.includes(query) || (s.name && s.name.toUpperCase().includes(query))
        );
    }

    // ==========================================
    // Internal Live Tick Handling & Candle Aggregation
    // ==========================================

    private handleLiveTick(tick: MarketTick): void {
        if (this.isDestroyed) return;
        const sym = tick.symbol;
        const ltp = tick.ltp;
        const tickVolume = tick.volume;
        const tickTimeSec =
            tick.timestamp > 1e11 ? Math.floor(tick.timestamp / 1000) : tick.timestamp;

        // In Mock mode, bypass the strict 09:15-15:30 IST market check to allow 24/7 testing and candle formation.
        // In Production/Fyers mode, strictly enforce market hours: when the market is closed (night/weekend/holiday),
        // completely drop incoming ticks so the chart remains 100% frozen and static (production Zerodha/Fyers standard).
        const isMock = env.MARKET_DATA_PROVIDER === "mock";
        const marketOpen = isMock || isIndianMarketOpen(tick.timestamp);

        if (!marketOpen) {
            return;
        }

        // Deliver live bar updates to matching subscribers
        for (const sub of this.subscribers.values()) {
            if (sub.symbol === sym) {
                const bucketStart =
                    Math.floor(tickTimeSec / sub.intervalSec) * sub.intervalSec;

                // Active market hours: handle real-time candle formation and delta volume
                if (!sub.currentBar || bucketStart > sub.currentBar.time) {
                    // Period rolled over or new candle formation
                    let initialCandleVol: number | undefined;
                    if (tickVolume !== undefined) {
                        if (tickVolume > 10_000) {
                            // Fyers cumulative day volume: reset baseline for this new candle
                            sub.startDayVolume = tickVolume;
                            initialCandleVol = 0;
                        } else {
                            initialCandleVol = tickVolume;
                        }
                    }

                    sub.currentBar = {
                        time: bucketStart,
                        open: sub.currentBar ? sub.currentBar.close : ltp,
                        high: sub.currentBar ? Math.max(sub.currentBar.close, ltp) : ltp,
                        low: sub.currentBar ? Math.min(sub.currentBar.close, ltp) : ltp,
                        close: ltp,
                        volume: initialCandleVol,
                    };
                } else {
                    // Intra-candle live update within active market hours
                    let updatedVolume = sub.currentBar.volume;
                    if (tickVolume !== undefined) {
                        if (tickVolume > 10_000 && sub.startDayVolume !== undefined) {
                            // Subtract candle baseline so cumulative day volume doesn't inflate candle
                            updatedVolume = Math.max(0, tickVolume - sub.startDayVolume);
                        } else if (tickVolume <= 10_000) {
                            // Incremental trade volume
                            updatedVolume = (sub.currentBar.volume ?? 0) + tickVolume;
                        }
                    }

                    sub.currentBar = {
                        ...sub.currentBar,
                        high: Math.max(sub.currentBar.high, ltp),
                        low: Math.min(sub.currentBar.low, ltp),
                        close: ltp,
                        volume: updatedVolume,
                    };
                }

                sub.onBar({ ...sub.currentBar });
                this.onBarListener?.({ ...sub.currentBar });
            }
        }

        // Notify external quote listeners (e.g., Watchlist Header LTP pill)
        if (this.onTickCallback) {
            this.onTickCallback(ltp, tick.change, tick.changePercent, sym);
        }
    }

    /**
     * Teardown active subscriptions and listeners.
     */
    destroy(): void {
        this.isDestroyed = true;

        for (const sub of this.subscribers.values()) {
            sub.unsubWs?.();
        }
        this.subscribers.clear();

        this.onTickCallback = undefined;
        this.onBarListener = undefined;
    }
}
