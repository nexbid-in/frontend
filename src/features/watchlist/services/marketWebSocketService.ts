import { env } from "@/config/env";

export interface MarketTick {
    symbol: string;
    ltp: number;
    open: number;
    high: number;
    low: number;
    close: number;
    dayOpen?: number;
    dayHigh?: number;
    dayLow?: number;
    prevClose?: number;
    volume?: number;
    change: number;
    changePercent: number;
    timestamp: number;
    atp?: number;
    bidPrice?: number | null;
    askPrice?: number | null;
    totalBuyQty?: number | null;
    totalSellQty?: number | null;
}

export type TickHandler = (tick: MarketTick) => void;

export interface InstrumentStatusEvent {
    stockId: string;
    symbol: string;
    isActive: boolean;
    isTradable: boolean;
    timestamp: number;
}

export type InstrumentStatusHandler = (event: InstrumentStatusEvent) => void;

interface ClientWsMessage {
    action: "subscribe" | "unsubscribe";
    symbol: string;
}

function getSymbolAliases(symbol: string): string[] {
    const sym = symbol.toUpperCase().trim();
    const spaceless = sym.replace(/\s+/g, "");
    const aliases = new Set<string>([sym, spaceless]);
    if (spaceless === "NIFTY50" || sym === "NIFTY 50" || sym === "NIFTY") {
        aliases.add("NIFTY 50");
        aliases.add("NIFTY50");
        aliases.add("NIFTY");
    } else if (spaceless === "BANKNIFTY" || sym === "NIFTY BANK" || spaceless === "NIFTYBANK") {
        aliases.add("BANKNIFTY");
        aliases.add("NIFTY BANK");
        aliases.add("NIFTYBANK");
    }
    return Array.from(aliases);
}

class MarketWebSocketService {
    private ws: WebSocket | null = null;
    private subscribers = new Map<string, Set<TickHandler>>();
    private statusListeners = new Set<InstrumentStatusHandler>();
    private pendingUnsubscribes = new Map<string, ReturnType<typeof setTimeout>>();
    private latestTicks = new Map<string, MarketTick>();
    private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
    private resumeDebounceTimer: ReturnType<typeof setTimeout> | null = null;
    private isExplicitlyDestroyed = false;
    private reconnectAttempts = 0;
    private readonly DEBOUNCE_MS = 500;

    constructor() {
        if (typeof window !== "undefined") {
            document.addEventListener("visibilitychange", this.handleVisibilityChange);
            window.addEventListener("focus", this.handleWindowFocus);
            window.addEventListener("online", this.handleOnline);
        }
    }

    private scheduleResume = (): void => {
        if (this.resumeDebounceTimer) {
            clearTimeout(this.resumeDebounceTimer);
        }
        this.resumeDebounceTimer = setTimeout(() => {
            this.resumeDebounceTimer = null;
            this.handleResume();
        }, 300);
    };

    private handleVisibilityChange = (): void => {
        if (document.visibilityState === "visible") {
            this.scheduleResume();
        }
    };

    private handleWindowFocus = (): void => {
        this.scheduleResume();
    };

    private handleOnline = (): void => {
        this.scheduleResume();
    };

    private handleResume = (): void => {
        if (this.isExplicitlyDestroyed) return;

        if (!this.ws || this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
            this.ensureConnected();
            return;
        }

        if (this.ws.readyState === WebSocket.CONNECTING) {
            return;
        }

        if (this.ws.readyState === WebSocket.OPEN) {
            for (const [symbol, handlers] of this.subscribers.entries()) {
                if (handlers.size > 0) {
                    const timer = this.pendingUnsubscribes.get(symbol);
                    if (timer) {
                        clearTimeout(timer);
                        this.pendingUnsubscribes.delete(symbol);
                    }
                }
            }
        }
    };

    public getLatestTick(symbol: string): MarketTick | undefined {
        for (const alias of getSymbolAliases(symbol)) {
            const tick = this.latestTicks.get(alias);
            if (tick) return tick;
        }
        return undefined;
    }

    public subscribe(symbol: string, handler: TickHandler): () => void {
        const sym = symbol.toUpperCase().trim();

        if (this.isExplicitlyDestroyed) {
            this.isExplicitlyDestroyed = false;
        }

        const pendingTimer = this.pendingUnsubscribes.get(sym);
        if (pendingTimer) {
            clearTimeout(pendingTimer);
            this.pendingUnsubscribes.delete(sym);
        }

        let set = this.subscribers.get(sym);
        const isFirstSubscriber = !set || set.size === 0;
        if (!set) {
            set = new Set<TickHandler>();
            this.subscribers.set(sym, set);
        }
        set.add(handler);

        this.ensureConnected();

        if (isFirstSubscriber && this.ws?.readyState === WebSocket.OPEN) {
            this.send({ action: "subscribe", symbol: sym });
        }

        return () => {
            this.unsubscribe(sym, handler);
        };
    }

    /**
     * Registers a listener for real-time `INSTRUMENT_STATUS` broadcasts and ensures
     * the WebSocket connection stays active to receive updates.
     */
    public onInstrumentStatusChange(handler: InstrumentStatusHandler): () => void {
        if (this.isExplicitlyDestroyed) {
            this.isExplicitlyDestroyed = false;
        }

        this.statusListeners.add(handler);
        this.ensureConnected();

        return () => {
            this.statusListeners.delete(handler);
        };
    }

    public unsubscribe(symbol: string, handler: TickHandler): void {
        const sym = symbol.toUpperCase().trim();
        const set = this.subscribers.get(sym);
        if (!set) return;

        set.delete(handler);

        if (set.size > 0) return;

        this.subscribers.delete(sym);

        const existingTimer = this.pendingUnsubscribes.get(sym);
        if (existingTimer) {
            clearTimeout(existingTimer);
        }

        const timer = setTimeout(() => {
            this.pendingUnsubscribes.delete(sym);

            const currentSet = this.subscribers.get(sym);
            if (!currentSet || currentSet.size === 0) {
                this.send({ action: "unsubscribe", symbol: sym });
            }
        }, this.DEBOUNCE_MS);

        this.pendingUnsubscribes.set(sym, timer);
    }

    public ensureConnected(): void {
        if (this.isExplicitlyDestroyed) return;
        if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
            return;
        }

        try {
            const wsUrl = `${env.WS_URL}/ws/market-feed`;
            const socket = new WebSocket(wsUrl);
            this.ws = socket;

            socket.onopen = () => {
                if (this.isExplicitlyDestroyed) {
                    socket.close();
                    return;
                }
                this.reconnectAttempts = 0;

                for (const [symbol, handlers] of this.subscribers.entries()) {
                    if (handlers.size > 0) {
                        this.send({ action: "subscribe", symbol });
                    }
                }
            };

            socket.onmessage = (event: MessageEvent) => {
                this.handleMessage(event.data);
            };

            socket.onerror = (err) => {
                console.warn("[MarketWebSocketService] WebSocket error:", err);
            };

            socket.onclose = () => {
                this.ws = null;
                if (!this.isExplicitlyDestroyed && this.hasActiveSubscribers() && !this.reconnectTimeout) {
                    const delay = Math.min(1000 * Math.pow(1.5, this.reconnectAttempts), 10000);
                    this.reconnectAttempts++;
                    this.reconnectTimeout = setTimeout(() => {
                        this.reconnectTimeout = null;
                        this.ensureConnected();
                    }, delay);
                }
            };
        } catch (err) {
            console.warn("[MarketWebSocketService] Failed to establish WebSocket:", err);
        }
    }

    private hasActiveSubscribers(): boolean {
        for (const set of this.subscribers.values()) {
            if (set.size > 0) return true;
        }
        return false;
    }

    private send(msg: ClientWsMessage): void {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            try {
                this.ws.send(JSON.stringify(msg));
            } catch {
            }
        }
    }

    private handleMessage(raw: unknown): void {
        try {
            const text = typeof raw === "string" ? raw : String(raw);
            const payload = JSON.parse(text);

            if (
                payload?.type === "INSTRUMENT_STATUS" &&
                typeof payload.stockId === "string" &&
                typeof payload.symbol === "string" &&
                typeof payload.isActive === "boolean" &&
                typeof payload.isTradable === "boolean"
            ) {
                const event: InstrumentStatusEvent = {
                    stockId: payload.stockId,
                    symbol: payload.symbol.toUpperCase().trim(),
                    isActive: payload.isActive,
                    isTradable: payload.isTradable,
                    timestamp: typeof payload.timestamp === "number" ? payload.timestamp : Date.now(),
                };
                this.statusListeners.forEach((cb) => {
                    try {
                        cb(event);
                    } catch (err) {
                        console.error("[MarketWebSocketService] Instrument status callback error:", err);
                    }
                });
                return;
            }

            if (payload?.type === "TICK" && typeof payload.symbol === "string") {
                const sym = payload.symbol.toUpperCase().trim();
                const ltp = Number(payload.data?.ltp ?? payload.ltp ?? payload.data?.price ?? payload.price);
                if (isNaN(ltp) || ltp <= 0) return;

                const pickPositive = (a: unknown, b: unknown): number | undefined => {
                    if (typeof a === "number" && Number.isFinite(a) && a > 0) return a;
                    if (typeof b === "number" && Number.isFinite(b) && b > 0) return b;
                    return undefined;
                };

                const dayOpen = pickPositive(payload.data?.open, payload.open);
                const dayHigh = pickPositive(payload.data?.high, payload.high);
                const dayLow = pickPositive(payload.data?.low, payload.low);
                const prevClose = pickPositive(payload.data?.close, payload.close);

                const open = typeof payload.data?.open === "number" ? payload.data.open : dayOpen ?? ltp;
                const high = typeof payload.data?.high === "number" ? payload.data.high : dayHigh ?? ltp;
                const low = typeof payload.data?.low === "number" ? payload.data.low : dayLow ?? ltp;
                const close = typeof payload.data?.close === "number" ? payload.data.close : prevClose ?? ltp;
                const rawVolume = payload.data?.volume ?? payload.volume;
                const volume =
                    typeof rawVolume === "number" && Number.isFinite(rawVolume)
                        ? rawVolume
                        : undefined;
                let change =
                    typeof payload.data?.change === "number"
                        ? payload.data.change
                        : typeof payload.change === "number"
                        ? payload.change
                        : 0;
                let changePercent =
                    typeof payload.data?.changePercent === "number"
                        ? payload.data.changePercent
                        : typeof payload.changePercent === "number"
                        ? payload.changePercent
                        : 0;

                if (change === 0 && ltp > 0) {
                    const basePrice = close > 0 && close !== ltp ? close : open > 0 && open !== ltp ? open : 0;
                    if (basePrice > 0) {
                        change = Math.round((ltp - basePrice) * 100) / 100;
                        changePercent = Math.round(((ltp - basePrice) / basePrice) * 10000) / 100;
                    }
                }

                const rawTimestamp =
                    typeof payload.data?.timestamp === "number" && payload.data.timestamp > 0
                        ? payload.data.timestamp
                        : Date.now();
                const timestamp = rawTimestamp > 1e11 ? rawTimestamp : rawTimestamp * 1000;

                const atp =
                    typeof payload.data?.atp === "number"
                        ? payload.data.atp
                        : typeof payload.atp === "number"
                        ? payload.atp
                        : undefined;
                const bidPrice =
                    typeof payload.data?.bidPrice === "number"
                        ? payload.data.bidPrice
                        : typeof payload.bidPrice === "number"
                        ? payload.bidPrice
                        : payload.data?.bidPrice === null || payload.bidPrice === null
                        ? null
                        : undefined;
                const askPrice =
                    typeof payload.data?.askPrice === "number"
                        ? payload.data.askPrice
                        : typeof payload.askPrice === "number"
                        ? payload.askPrice
                        : payload.data?.askPrice === null || payload.askPrice === null
                        ? null
                        : undefined;
                const totalBuyQty =
                    typeof payload.data?.totalBuyQty === "number"
                        ? payload.data.totalBuyQty
                        : typeof payload.totalBuyQty === "number"
                        ? payload.totalBuyQty
                        : payload.data?.totalBuyQty === null || payload.totalBuyQty === null
                        ? null
                        : undefined;
                const totalSellQty =
                    typeof payload.data?.totalSellQty === "number"
                        ? payload.data.totalSellQty
                        : typeof payload.totalSellQty === "number"
                        ? payload.totalSellQty
                        : payload.data?.totalSellQty === null || payload.totalSellQty === null
                        ? null
                        : undefined;

                const tick: MarketTick = {
                    symbol: sym,
                    ltp,
                    open,
                    high,
                    low,
                    close,
                    dayOpen,
                    dayHigh,
                    dayLow,
                    prevClose,
                    volume,
                    change,
                    changePercent,
                    timestamp,
                    atp,
                    bidPrice,
                    askPrice,
                    totalBuyQty,
                    totalSellQty,
                };

                const aliases = getSymbolAliases(sym);
                for (const alias of aliases) {
                    this.latestTicks.set(alias, tick);
                }

                const notified = new Set<TickHandler>();
                for (const alias of aliases) {
                    const set = this.subscribers.get(alias);
                    if (set) {
                        set.forEach((cb) => {
                            if (!notified.has(cb)) {
                                notified.add(cb);
                                try {
                                    cb(tick);
                                } catch (err) {
                                    console.error("[MarketWebSocketService] Tick callback error:", err);
                                }
                            }
                        });
                    }
                }
            }
        } catch (err) {
            console.warn("[MarketWebSocketService] Error parsing WS message:", err);
        }
    }

    public reset(): void {
        for (const timer of this.pendingUnsubscribes.values()) {
            clearTimeout(timer);
        }
        this.pendingUnsubscribes.clear();

        if (this.reconnectTimeout) {
            clearTimeout(this.reconnectTimeout);
            this.reconnectTimeout = null;
        }

        if (this.resumeDebounceTimer) {
            clearTimeout(this.resumeDebounceTimer);
            this.resumeDebounceTimer = null;
        }

        if (this.ws) {
            try {
                this.ws.close();
            } catch {
            }
            this.ws = null;
        }

        this.subscribers.clear();
        this.statusListeners.clear();
        this.latestTicks.clear();
        this.reconnectAttempts = 0;
        this.isExplicitlyDestroyed = false;
    }

    public destroy(): void {
        this.isExplicitlyDestroyed = true;
        if (typeof window !== "undefined") {
            document.removeEventListener("visibilitychange", this.handleVisibilityChange);
            window.removeEventListener("focus", this.handleWindowFocus);
            window.removeEventListener("online", this.handleOnline);
        }
        for (const timer of this.pendingUnsubscribes.values()) {
            clearTimeout(timer);
        }
        this.pendingUnsubscribes.clear();

        if (this.reconnectTimeout) {
            clearTimeout(this.reconnectTimeout);
            this.reconnectTimeout = null;
        }

        if (this.resumeDebounceTimer) {
            clearTimeout(this.resumeDebounceTimer);
            this.resumeDebounceTimer = null;
        }

        if (this.ws) {
            try {
                this.ws.close();
            } catch {
            }
            this.ws = null;
        }
        this.subscribers.clear();
        this.statusListeners.clear();
        this.latestTicks.clear();
    }
}

export const marketWebSocketService = new MarketWebSocketService();
