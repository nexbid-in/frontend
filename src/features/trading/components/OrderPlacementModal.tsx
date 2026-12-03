import React, { useEffect, useMemo, useRef, useState } from "react";
import { RadioPillOption } from "@/components/ui";
import { useDraggableModal, useEscapeKey } from "@/hooks";
import { usePlaceOrderMutation, useMarketStatusQuery, useHoldingsQuery } from "../hooks/useTrading";
import { useWalletOverview } from "@/features/funds";
import { useLiveStockQuote } from "@/features/watchlist";
import type { OrderSide, OrderType, ProductType } from "../types";
import { OrderModalHeader } from "./OrderModalHeader";
import { OrderMarginSummary } from "./OrderMarginSummary";

export interface OrderPlacementModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialSymbol?: string;
    initialSide?: OrderSide;
    initialExchange?: string;
    stockName?: string;
    initialPrice?: number;
    initialProductType?: ProductType;
    initialQuantity?: number;
}

interface OrderPlacementFormProps {
    onClose: () => void;
    initialSymbol: string;
    initialSide: OrderSide;
    initialExchange: string;
    stockName?: string;
    initialPrice?: number;
    initialProductType?: ProductType;
    initialQuantity?: number;
}

const STORAGE_KEY = "nexbid_order_modal_position";

const OrderPlacementForm: React.FC<OrderPlacementFormProps> = ({
    onClose,
    initialSymbol,
    initialSide,
    initialExchange,
    stockName,
    initialPrice,
    initialProductType,
    initialQuantity,
}) => {
    const symbol = initialSymbol.toUpperCase().trim();
    const liveQuote = useLiveStockQuote(symbol);
    const { data: wallet } = useWalletOverview({ enabled: true });
    const { data: marketStatus } = useMarketStatusQuery();
    const { data: holdingsData } = useHoldingsQuery();
    const placeOrderMutation = usePlaceOrderMutation();

    const currentHolding = holdingsData?.holdings?.find(
        (h) => h.symbol.toUpperCase() === symbol
    );
    const holdingQty = currentHolding?.quantity ?? 0;

    const isEnforcingHours = Boolean(marketStatus?.enforceMarketHours);
    const isMarketClosed = isEnforcingHours && marketStatus ? !marketStatus.isOpen : false;
    const isMisBlocked = isEnforcingHours && Boolean(marketStatus?.isOpen && !marketStatus.isMisAllowed);

    const currentPrice = liveQuote.price > 0 ? liveQuote.price : initialPrice ?? 0;

    const [side, setSide] = useState<OrderSide>(initialSide);
    const [productType, setProductType] = useState<ProductType>(
        () => initialProductType ?? (isMisBlocked ? "CNC" : "MIS")
    );
    const [orderType, setOrderType] = useState<OrderType>("MARKET");
    const [quantity, setQuantity] = useState<string>(() =>
        initialQuantity && initialQuantity > 0 ? String(initialQuantity) : "1"
    );
    const [limitPrice, setLimitPrice] = useState<string>(() =>
        currentPrice > 0 ? currentPrice.toFixed(2) : ""
    );
    const [manualAmo, setManualAmo] = useState<boolean>(false);

    // When market hours are enforced, AMO follows exchange status rather than the manual toggle
    const isAmo = isEnforcingHours ? isMarketClosed : manualAmo;
    const qtyInputRef = useRef<HTMLInputElement>(null);

    const { modalRef, position, isDragging, handlePointerDown } = useDraggableModal({
        storageKey: STORAGE_KEY,
    });

    useEscapeKey(true, onClose);

    useEffect(() => {
        const timer = setTimeout(() => {
            qtyInputRef.current?.focus();
        }, 50);
        return () => clearTimeout(timer);
    }, []);

    const handleOrderTypeChange = (type: OrderType) => {
        setOrderType(type);
        if (type === "LIMIT" && (!limitPrice || Number(limitPrice) <= 0)) {
            setLimitPrice(currentPrice.toFixed(2));
        }
    };

    const effectivePrice =
        orderType === "LIMIT" && Number(limitPrice) > 0 ? Number(limitPrice) : currentPrice;
    const parsedQty = parseInt(quantity, 10);
    const numericQty = !isNaN(parsedQty) && parsedQty > 0 ? parsedQty : 0;
    const totalOrderValue = Math.max(0, numericQty * effectivePrice);

    const isDeliverySell = side === "SELL" && productType === "CNC";
    const marginRequired = isDeliverySell
        ? 0
        : productType === "MIS"
        ? totalOrderValue / 5
        : totalOrderValue;

    const marginAvailable = wallet?.availableMargin ?? wallet?.balance ?? 0;
    const isShortOnMargin = !isDeliverySell && marginRequired > marginAvailable && marginAvailable > 0;
    const isZeroBalance = !isDeliverySell && marginAvailable <= 0;

    const isQtyInvalid = quantity.trim() === "" || isNaN(parsedQty) || parsedQty < 1;

    const isFormValid = useMemo(() => {
        const parsed = parseInt(quantity, 10);
        if (!quantity.trim() || isNaN(parsed) || parsed < 1 || !Number.isInteger(parsed)) return false;
        if (orderType === "LIMIT" && (isNaN(Number(limitPrice)) || Number(limitPrice) <= 0)) {
            return false;
        }
        if (!isDeliverySell && (isShortOnMargin || isZeroBalance)) return false;
        if (isMisBlocked && productType === "MIS") return false;
        return true;
    }, [quantity, orderType, limitPrice, isShortOnMargin, isZeroBalance, isMisBlocked, productType, isDeliverySell]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const parsed = parseInt(quantity, 10);
        if (!isFormValid || placeOrderMutation.isPending || isNaN(parsed) || parsed < 1) return;

        try {
            await placeOrderMutation.mutateAsync({
                symbol,
                side,
                orderType,
                productType,
                quantity: parsed,
                price: orderType === "LIMIT" ? Number(limitPrice) : undefined,
                isAmo,
            });
            onClose();
        } catch {
        }
    };

    const isBuy = side === "BUY";
    const accentBg = isBuy ? "bg-[#00873e]" : "bg-[#c83200]";
    const accentBorder = isBuy ? "border-[#00873e]" : "border-[#c83200]";

    const stepQuantity = (delta: number) => {
        const current = parseInt(quantity, 10);
        const next = isNaN(current) ? 1 : Math.max(1, current + delta);
        setQuantity(String(next));
    };

    return (
        <>
            {isDragging && (
                <div
                    className="fixed inset-0 z-[99] cursor-grabbing select-none pointer-events-auto"
                    style={{ cursor: "grabbing" }}
                />
            )}

            <div className="fixed inset-0 z-[100] pointer-events-none overflow-hidden animate-in fade-in duration-150">
                <div
                    ref={modalRef}
                    style={{
                        position: "fixed",
                        left: `${position.x}px`,
                        top: `${position.y}px`,
                        width: "calc(100vw - 32px)",
                        maxWidth: "36rem",
                    }}
                    className="pointer-events-auto bg-dash-panel border border-dash-border rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
                    onClick={(e) => e.stopPropagation()}
                >
                    <OrderModalHeader
                        symbol={symbol}
                        exchange={initialExchange}
                        stockName={stockName}
                        currentPrice={currentPrice}
                        quoteChange={liveQuote.change}
                        quoteChangePercent={liveQuote.changePercent}
                        isQuotePositive={liveQuote.isPositive}
                        flashDirection={liveQuote.flashDirection}
                        side={side}
                        onSideChange={setSide}
                        isDragging={isDragging}
                        onPointerDown={handlePointerDown}
                        onClose={onClose}
                        isAmo={isAmo}
                        isEnforcingHours={isEnforcingHours}
                        marketIstTime={marketStatus?.currentIstTime}
                        onDisableManualAmo={() => setManualAmo(false)}
                        isMisBlocked={isMisBlocked}
                    />

                    <form onSubmit={handleSubmit} className="p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-6">
                                <RadioPillOption
                                    label="Intraday"
                                    sublabel="MIS"
                                    selected={productType === "MIS"}
                                    disabled={isMisBlocked}
                                    onSelect={() => setProductType("MIS")}
                                    accentBorderClassName={accentBorder}
                                    accentBgClassName={accentBg}
                                    badge={
                                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary-green/20 text-primary-green font-mono">
                                            5x
                                        </span>
                                    }
                                />
                                <RadioPillOption
                                    label="Longterm"
                                    sublabel="CNC"
                                    selected={productType === "CNC"}
                                    onSelect={() => setProductType("CNC")}
                                    accentBorderClassName={accentBorder}
                                    accentBgClassName={accentBg}
                                />
                            </div>

                            <span className="text-[11px] text-dash-text-muted">
                                {productType === "MIS" ? "5x Leverage active" : "Full Delivery (1x)"}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="order-qty-input" className="block text-xs font-medium text-dash-text-muted mb-1.5">
                                    Quantity
                                </label>
                                <div className="relative flex items-center">
                                    <button
                                        type="button"
                                        onClick={() => stepQuantity(-1)}
                                        className="absolute left-1 p-1 text-dash-text-muted hover:text-dash-text rounded hover:bg-dash-card transition-colors cursor-pointer"
                                        tabIndex={-1}
                                        aria-label="Decrease quantity"
                                    >
                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                                            <line x1="5" y1="12" x2="19" y2="12" />
                                        </svg>
                                    </button>
                                    <input
                                        id="order-qty-input"
                                        ref={qtyInputRef}
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={quantity}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (val === "") {
                                                setQuantity("");
                                                return;
                                            }
                                            const parsed = parseInt(val, 10);
                                            setQuantity(isNaN(parsed) ? "" : String(Math.max(0, parsed)));
                                        }}
                                        className={`w-full text-center bg-dash-panel-2 border rounded-lg py-2 px-7 text-xs font-mono font-semibold text-dash-text focus:outline-none transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                                            isQtyInvalid
                                                ? "border-[#ef4444] focus:border-[#ef4444]"
                                                : "border-dash-border focus:border-primary-green"
                                        }`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => stepQuantity(1)}
                                        className="absolute right-1 p-1 text-dash-text-muted hover:text-dash-text rounded hover:bg-dash-card transition-colors cursor-pointer"
                                        tabIndex={-1}
                                        aria-label="Increase quantity"
                                    >
                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                                            <line x1="12" y1="5" x2="12" y2="19" />
                                            <line x1="5" y1="12" x2="19" y2="12" />
                                        </svg>
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label htmlFor="order-price-input" className="block text-xs font-medium text-dash-text-muted mb-1.5">
                                    Price (₹)
                                </label>
                                <input
                                    id="order-price-input"
                                    type="number"
                                    step="0.05"
                                    min="0.05"
                                    disabled={orderType === "MARKET"}
                                    value={orderType === "MARKET" ? "Market" : limitPrice}
                                    onChange={(e) => setLimitPrice(e.target.value)}
                                    placeholder="0.00"
                                    className={`w-full text-center border rounded-lg py-2 px-3 text-xs font-mono font-semibold transition-colors ${
                                        orderType === "MARKET"
                                            ? "bg-dash-panel-2/50 border-dash-border text-dash-text-muted cursor-not-allowed italic"
                                            : "bg-dash-panel-2 border-dash-border text-dash-text focus:outline-none focus:border-primary-green"
                                    }`}
                                    required={orderType === "LIMIT"}
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                            <div className="flex items-center gap-6">
                                <RadioPillOption
                                    label="Market"
                                    selected={orderType === "MARKET"}
                                    onSelect={() => handleOrderTypeChange("MARKET")}
                                    accentBorderClassName={accentBorder}
                                    accentBgClassName={accentBg}
                                />
                                <RadioPillOption
                                    label="Limit"
                                    selected={orderType === "LIMIT"}
                                    onSelect={() => handleOrderTypeChange("LIMIT")}
                                    accentBorderClassName={accentBorder}
                                    accentBgClassName={accentBg}
                                />
                            </div>

                            {!isEnforcingHours && !isAmo && (
                                <button
                                    type="button"
                                    onClick={() => setManualAmo(true)}
                                    className="text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
                                >
                                    Test AMO
                                </button>
                            )}
                        </div>

                        {((placeOrderMutation.error as (Error & { code?: string }) | null)?.code === "STOCK_NOT_TRADABLE") && (
                            <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
                                {placeOrderMutation.error?.message || "This instrument is not eligible for trading."}
                            </div>
                        )}

                        <OrderMarginSummary
                            symbol={symbol}
                            side={side}
                            quantity={quantity}
                            isAmo={isAmo}
                            isDeliverySell={isDeliverySell}
                            holdingQty={holdingQty}
                            marginRequired={marginRequired}
                            marginAvailable={marginAvailable}
                            isShortOnMargin={isShortOnMargin}
                            isZeroBalance={isZeroBalance}
                            isFormValid={isFormValid}
                            isSubmitting={placeOrderMutation.isPending}
                            accentBgClassName={accentBg}
                            onClose={onClose}
                        />
                    </form>
                </div>
            </div>
        </>
    );
};

export const OrderPlacementModal: React.FC<OrderPlacementModalProps> = ({
    isOpen,
    onClose,
    initialSymbol = "TATAMOTORS",
    initialSide = "BUY",
    initialExchange = "NSE",
    stockName,
    initialPrice,
    initialProductType,
    initialQuantity,
}) => {
    if (!isOpen) return null;

    return (
        <OrderPlacementForm
            key={`${initialSymbol}-${initialSide}-${initialProductType ?? "AUTO"}-${initialQuantity ?? 1}-${initialPrice ?? 0}`}
            onClose={onClose}
            initialSymbol={initialSymbol}
            initialSide={initialSide}
            initialExchange={initialExchange}
            stockName={stockName}
            initialPrice={initialPrice}
            initialProductType={initialProductType}
            initialQuantity={initialQuantity}
        />
    );
};
