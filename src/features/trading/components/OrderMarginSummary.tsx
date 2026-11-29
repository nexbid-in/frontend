import type { FC } from "react";
import { Spinner } from "@/components/ui";
import { formatINR } from "@/utils";
import type { OrderSide } from "../types";

export interface OrderMarginSummaryProps {
    symbol: string;
    side: OrderSide;
    quantity: string;
    isAmo: boolean;
    isDeliverySell: boolean;
    holdingQty: number;
    marginRequired: number;
    marginAvailable: number;
    isShortOnMargin: boolean;
    isZeroBalance: boolean;
    isFormValid: boolean;
    isSubmitting: boolean;
    accentBgClassName: string;
    onClose: () => void;
}

/**
 * Renders margin validation notices, required/holding vs available margin summary,
 * and Cancel / Submit order action buttons.
 */
export const OrderMarginSummary: FC<OrderMarginSummaryProps> = ({
    symbol,
    side,
    quantity,
    isAmo,
    isDeliverySell,
    holdingQty,
    marginRequired,
    marginAvailable,
    isShortOnMargin,
    isZeroBalance,
    isFormValid,
    isSubmitting,
    accentBgClassName,
    onClose,
}) => {
    const trimmedQty = quantity.trim();

    return (
        <>
            {isShortOnMargin && (
                <div className="text-[11px] text-[#ef4444] font-medium flex items-center gap-1.5 pt-1">
                    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>Insufficient funds (Need ₹{formatINR(marginRequired - marginAvailable)} more)</span>
                </div>
            )}
            {isZeroBalance && (
                <div className="text-[11px] text-[#ef4444] font-medium pt-1">
                    No margin available. Please add funds to trade.
                </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-dash-border/60">
                <div className="flex items-center gap-3 text-xs">
                    {isDeliverySell ? (
                        holdingQty > 0 && (
                            <>
                                <div>
                                    <span className="text-[11px] text-dash-text-muted mr-1.5">Holding:</span>
                                    <span className="font-mono font-bold text-dash-text">
                                        {holdingQty} Qty
                                    </span>
                                </div>
                                <span className="text-dash-border">|</span>
                            </>
                        )
                    ) : (
                        <>
                            <div>
                                <span className="text-[11px] text-dash-text-muted mr-1.5">Margin:</span>
                                <span className="font-mono font-bold text-dash-text">
                                    ₹{formatINR(marginRequired)}
                                </span>
                            </div>
                            <span className="text-dash-border">|</span>
                        </>
                    )}
                    <div>
                        <span className="text-[11px] text-dash-text-muted mr-1.5">Available:</span>
                        <span className="font-mono font-medium text-dash-text-muted">
                            ₹{formatINR(marginAvailable)}
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-xs font-medium text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 rounded-lg border border-transparent transition-colors cursor-pointer"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={!isFormValid || isSubmitting}
                        className={`px-5 py-2 text-xs font-bold text-white rounded-lg transition-all shadow-md flex items-center gap-2 ${
                            !isFormValid
                                ? "opacity-50 cursor-not-allowed bg-dash-card text-dash-text-muted"
                                : `${accentBgClassName} hover:brightness-110 active:scale-98 cursor-pointer`
                        }`}
                    >
                        {isSubmitting ? (
                            <>
                                <Spinner size="sm" className="text-white" />
                                <span>Placing {isAmo ? "AMO" : "Order"}...</span>
                            </>
                        ) : (
                            <span>
                                {isAmo
                                    ? `Place AMO ${side}${trimmedQty ? ` (${trimmedQty} Qty)` : ""}`
                                    : `${side}${trimmedQty ? ` ${trimmedQty}` : ""} ${symbol}`}
                            </span>
                        )}
                    </button>
                </div>
            </div>
        </>
    );
};
