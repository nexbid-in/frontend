import React from "react";
import { formatCurrencyINR, formatINR } from "@/utils";

interface BuyCreditsCardProps {
    presetAmounts: readonly number[];
    depositAmount: string;
    activePreset: number | null;
    realExchangeUnit: number;
    conversionRate: number | null;
    virtualExchangeAmount?: number | null;
    numericReal: number;
    virtualReceived: number;
    projectedMargin: number;
    walletStatus?: string;
    onAmountChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onSelectPreset: (amount: number) => void;
    onProceedToPayment: () => void;
}

export const BuyCreditsCard: React.FC<BuyCreditsCardProps> = ({
    presetAmounts,
    depositAmount,
    activePreset,
    realExchangeUnit,
    conversionRate,
    virtualExchangeAmount,
    numericReal,
    virtualReceived,
    projectedMargin,
    walletStatus,
    onAmountChange,
    onSelectPreset,
    onProceedToPayment,
}) => {
    const isWalletRestricted = walletStatus === "FROZEN" || walletStatus === "SUSPENDED";
    const walletStatusLabel = walletStatus === "SUSPENDED" ? "suspended" : "frozen";
    const hasRate = conversionRate !== null && conversionRate > 0;
    const rateLabel = hasRate
        ? Number.isInteger(conversionRate)
            ? conversionRate.toString()
            : conversionRate.toFixed(2)
        : "—";
    const virtualUnitAmount =
        typeof virtualExchangeAmount === "number" && virtualExchangeAmount > 0
            ? virtualExchangeAmount
            : hasRate
            ? conversionRate * realExchangeUnit
            : null;
    return (
        <div className="rounded-lg border border-dash-border bg-dash-panel-2 p-5 h-full flex flex-col justify-between overflow-hidden">
            <div className="space-y-4">
                <div className="border-b border-dash-border pb-3">
                    <h2 className="text-sm font-semibold text-dash-text">Buy Virtual Money</h2>
                    <p className="text-xs text-dash-text-muted mt-0.5">
                        Enter the real amount in INR. Virtual credits will be added to your available margin automatically at a{" "}
                        {hasRate ? `1:${rateLabel}` : "live"} ratio.
                    </p>
                </div>

                <div className="space-y-2.5">
                    <label
                        htmlFor="realAmountInput"
                        className="block text-xs font-medium text-dash-text-muted"
                    >
                        Deposit Amount (Real INR)
                    </label>

                    <div className="relative flex items-center">
                        <span className="absolute left-3.5 text-sm font-medium text-dash-text-muted select-none">
                            ₹
                        </span>
                        <input
                            type="number"
                            id="realAmountInput"
                            value={depositAmount}
                            onChange={onAmountChange}
                            min="100"
                            step="100"
                            placeholder="Enter amount"
                            className="w-full bg-dash-card border border-dash-border rounded-md pl-8 pr-16 py-2.5 text-sm font-medium text-dash-text focus:outline-none focus:border-primary-green transition-colors font-mono [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <span className="absolute right-3.5 text-xs font-medium text-dash-text-muted">
                            INR
                        </span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                        {presetAmounts.map((amt) => {
                            const isSelected = activePreset === amt;
                            return (
                                <button
                                    key={amt}
                                    type="button"
                                    onClick={() => onSelectPreset(amt)}
                                    className={`preset-btn px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer ${
                                        isSelected
                                            ? "border-primary-green bg-dash-card text-primary-green font-medium"
                                            : "border-dash-border bg-dash-card text-dash-text-muted hover:text-dash-text hover:border-dash-text-muted"
                                    }`}
                                >
                                    ₹{amt.toLocaleString("en-IN")}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="rounded-md border border-dash-border bg-dash-card p-4 space-y-3">
                    <div className="flex justify-between items-center text-xs text-dash-text-muted">
                        <span>Exchange Rate:</span>
                        <span className="font-mono text-dash-text">
                            {virtualUnitAmount !== null
                                ? `₹${formatINR(realExchangeUnit)} Real = ₹${formatINR(virtualUnitAmount)} Virtual`
                                : "Loading rate..."}
                        </span>
                    </div>
                    <div className="flex justify-between items-center text-xs text-dash-text-muted">
                        <span>Real Money to Deposit:</span>
                        <span id="summaryRealAmount" className="font-mono text-dash-text">
                            {formatCurrencyINR(numericReal)}
                        </span>
                    </div>
                    <div className="flex justify-between items-center pt-2.5 border-t border-dash-border">
                        <span className="text-xs font-medium text-dash-text">
                            Virtual Money to Receive:
                        </span>
                        <span
                            id="virtualAmountDisplay"
                            className="font-mono text-base font-semibold text-primary-green"
                        >
                            {formatCurrencyINR(virtualReceived)}
                        </span>
                    </div>
                    <div className="flex justify-between items-center text-xs text-dash-text-muted pt-1">
                        <span>Projected Available Margin:</span>
                        <span id="projectedBalance" className="font-mono text-dash-text font-medium">
                            {formatCurrencyINR(projectedMargin)}
                        </span>
                    </div>
                </div>
            </div>

            <div className="pt-3 space-y-2.5">
                {isWalletRestricted && (
                    <div className="p-2.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 leading-relaxed">
                        Your wallet is currently {walletStatusLabel}. Deposits are temporarily disabled.
                    </div>
                )}
                <button
                    type="button"
                    id="proceedPaymentBtn"
                    disabled={isWalletRestricted || !hasRate}
                    onClick={onProceedToPayment}
                    className="w-full py-2.5 bg-primary-green text-white text-xs font-semibold rounded hover:bg-primary-green-hover transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow"
                >
                    <span id="proceedBtnText">
                        {isWalletRestricted ? "Deposits Disabled" : "Proceed to Payment"}
                    </span>
                </button>
                <p className="text-[11px] text-center text-dash-text-muted">
                    Instant credit to your virtual trading margin upon confirmation.
                </p>
            </div>
        </div>
    );
};
