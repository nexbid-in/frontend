import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrencyINR } from "@/utils";
import { RefreshButton } from "@/components/ui";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";
import { useWalletOverview } from "../hooks/useWalletOverview";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { StatementModal, type StatementModalTab } from "../components/StatementModal";
import { PaymentModal } from "../components/PaymentModal";
import { WalletOverviewCards } from "../components/WalletOverviewCards";
import { BuyCreditsCard } from "../components/BuyCreditsCard";

const PRESET_AMOUNTS = [500, 1000, 2500, 5000, 10000];

export const FundsPage: React.FC = () => {
    const dispatch = useAppDispatch();
    const queryClient = useQueryClient();

    const {
        data: overview = null,
        isLoading: isLoadingOverview,
        isFetching: isFetchingOverview,
        error: queryError,
        refetch: refetchOverview,
    } = useWalletOverview();

    const overviewError = queryError instanceof Error ? queryError.message : null;

    const [depositAmount, setDepositAmount] = useState<string>("1000");
    const [activePreset, setActivePreset] = useState<number | null>(1000);

    const [isStatementOpen, setIsStatementOpen] = useState<boolean>(false);
    const [historyModalTab, setHistoryModalTab] = useState<StatementModalTab>("statement");
    const [isPaymentOpen, setIsPaymentOpen] = useState<boolean>(false);

    const realExchangeUnit = overview?.exchangeRate?.real ?? 1;
    const rawRatio =
        overview?.exchangeRate?.ratio ??
        (typeof overview?.exchangeRate?.virtual === "number" && realExchangeUnit > 0
            ? overview.exchangeRate.virtual / realExchangeUnit
            : null);
    const conversionRate =
        typeof rawRatio === "number" && Number.isFinite(rawRatio) && rawRatio > 0
            ? rawRatio
            : null;
    const ledgerBalance = overview?.balance ?? 0;
    const availableMargin = overview?.availableMargin ?? (overview?.balance !== undefined ? overview.balance - (overview.usedMargin ?? 0) : 0);
    const numericReal = parseFloat(depositAmount) || 0;
    const virtualReceived =
        numericReal > 0 && conversionRate !== null
            ? Math.round(numericReal * conversionRate * 100) / 100
            : 0;
    const projectedMargin = availableMargin + virtualReceived;

    const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setDepositAmount(val);

        const parsed = parseFloat(val);
        if (PRESET_AMOUNTS.includes(parsed)) {
            setActivePreset(parsed);
        } else {
            setActivePreset(null);
        }
    };

    const handleSelectPreset = (amount: number) => {
        setDepositAmount(amount.toString());
        setActivePreset(amount);
    };

    const handleOpenPayment = () => {
        if (!numericReal || numericReal < 10) {
            dispatch(
                showToast({
                    type: "error",
                    title: "Invalid Amount",
                    message: "Minimum deposit amount is ₹10.",
                })
            );
            return;
        }
        if (numericReal > 100000) {
            dispatch(
                showToast({
                    type: "error",
                    title: "Invalid Amount",
                    message: "Maximum deposit amount is ₹1,00,000.",
                })
            );
            return;
        }
        if (!Number.isInteger(numericReal)) {
            dispatch(
                showToast({
                    type: "error",
                    title: "Invalid Amount",
                    message: "Please enter a whole number amount without decimals.",
                })
            );
            return;
        }
        void refetchOverview();
        setIsPaymentOpen(true);
    };

    const handlePaymentSuccess = (virtualAmountAdded: number) => {
        setIsPaymentOpen(false);

        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.wallet.all });
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard.all });

        dispatch(
            showToast({
                type: "success",
                title: "Margin Credited Successfully",
                message: `${formatCurrencyINR(virtualAmountAdded)} V-INR has been added to your trading account.`,
                duration: 5000,
            })
        );
    };

    return (
        <div className="h-full p-2 overflow-hidden">
            <section className="h-full bg-dash-panel border border-dash-border rounded-md p-5 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-dash-border shrink-0">
                    <div>
                        <h1 className="text-base font-semibold text-dash-text tracking-tight">Funds Management</h1>
                        <p className="text-xs text-dash-text-muted mt-0.5">
                            Manage virtual trading margin and view transaction history
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <RefreshButton
                            variant="ghost"
                            isRefreshing={isFetchingOverview}
                            onClick={() => void refetchOverview()}
                            label="Refresh"
                            hideLabelOnMobile
                            title="Refresh overview"
                        />

                        <button
                            type="button"
                            id="openTopupHistoryBtn"
                            onClick={() => {
                                setHistoryModalTab("topup_history");
                                setIsStatementOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-dash-text-muted hover:text-dash-text transition-colors cursor-pointer"
                            title="View Top-up Orders & Gateway History"
                        >
                            <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="2"
                            >
                                <rect width="20" height="14" x="2" y="5" rx="2" />
                                <line x1="2" x2="22" y1="10" />
                            </svg>
                            <span className="hidden sm:inline">Top-up History</span>
                        </button>

                        <button
                            type="button"
                            id="openStatementBtn"
                            onClick={() => {
                                setHistoryModalTab("statement");
                                setIsStatementOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-green hover:text-primary-green-hover transition-colors cursor-pointer"
                        >
                            <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
                                <path d="M14 8H8" />
                                <path d="M16 12H8" />
                                <path d="M13 16H8" />
                            </svg>
                            <span>View Statement</span>
                        </button>
                    </div>
                </div>

                {overviewError && (
                    <div className="mt-3 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-center justify-between shrink-0">
                        <span>Failed to sync wallet data: {overviewError}</span>
                        <button
                            type="button"
                            onClick={() => void refetchOverview()}
                            className="text-xs font-medium underline text-rose-300 hover:text-rose-200 cursor-pointer"
                        >
                            Retry
                        </button>
                    </div>
                )}

                <div className="flex-1 pt-4 grid grid-cols-1 lg:grid-cols-2 gap-5 overflow-hidden">
                    <WalletOverviewCards
                        overview={overview}
                        isLoading={isLoadingOverview}
                        ledgerBalance={ledgerBalance}
                        availableMargin={availableMargin}
                    />

                    <BuyCreditsCard
                        presetAmounts={PRESET_AMOUNTS}
                        depositAmount={depositAmount}
                        activePreset={activePreset}
                        realExchangeUnit={realExchangeUnit}
                        conversionRate={conversionRate}
                        virtualExchangeAmount={overview?.exchangeRate?.virtual ?? null}
                        numericReal={numericReal}
                        virtualReceived={virtualReceived}
                        projectedMargin={projectedMargin}
                        walletStatus={overview?.tradingStatus}
                        onAmountChange={handleAmountChange}
                        onSelectPreset={handleSelectPreset}
                        onProceedToPayment={handleOpenPayment}
                    />
                </div>
            </section>

            <StatementModal
                isOpen={isStatementOpen}
                onClose={() => setIsStatementOpen(false)}
                overview={overview}
                initialTab={historyModalTab}
            />

            <PaymentModal
                isOpen={isPaymentOpen}
                onClose={() => setIsPaymentOpen(false)}
                realAmount={numericReal}
                virtualAmount={virtualReceived}
                realExchangeUnit={realExchangeUnit}
                conversionRate={conversionRate}
                virtualExchangeAmount={overview?.exchangeRate?.virtual ?? null}
                walletStatus={overview?.tradingStatus}
                onPaymentSuccess={handlePaymentSuccess}
            />
        </div>
    );
};
