import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { APP_ROUTES } from "@/constants/routes";
import { formatCurrencyINR, formatRelativeTime } from "@/utils";
import {
    useDeletePriceAlertMutation,
    usePriceAlertsQuery,
    useUpdatePriceAlertMutation,
} from "../hooks/usePriceAlerts";
import type { PriceAlertDTO } from "../types";
import { getConditionLabel } from "../utils/alertHelpers";
import { OpenAlgoDialogShell } from "./OpenAlgoDialogShell";

export interface PriceAlertsModalProps {
    isOpen: boolean;
    onClose: () => void;
    portalTarget: HTMLElement | null;
    activeSymbol: string;
    onCreateNew: () => void;
    onEditAlert: (alert: PriceAlertDTO) => void;
    onSelectSymbol?: (symbol: string, exchange?: string) => void;
}

export function PriceAlertsModal({
    isOpen,
    onClose,
    portalTarget,
    activeSymbol,
    onCreateNew,
    onEditAlert,
    onSelectSymbol,
}: PriceAlertsModalProps) {
    const navigate = useNavigate();
    const [scope, setScope] = useState<"SYMBOL" | "ALL">("SYMBOL");
    const { data: alerts = [], isLoading } = usePriceAlertsQuery();
    const updateMutation = useUpdatePriceAlertMutation();
    const deleteMutation = useDeletePriceAlertMutation();

    const upperSymbol = activeSymbol.toUpperCase();

    const symbolCount = useMemo(
        () => alerts.filter((a) => a.symbol.toUpperCase() === upperSymbol).length,
        [alerts, upperSymbol]
    );

    const visibleAlerts = useMemo(() => {
        if (scope === "SYMBOL") {
            return alerts.filter((a) => a.symbol.toUpperCase() === upperSymbol);
        }
        return alerts;
    }, [alerts, scope, upperSymbol]);

    const handleToggleStatus = (alert: PriceAlertDTO) => {
        const nextStatus = alert.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
        updateMutation.mutate({
            alertId: alert.id,
            payload: { status: nextStatus },
        });
    };

    return (
        <OpenAlgoDialogShell
            isOpen={isOpen}
            onClose={onClose}
            portalTarget={portalTarget}
            title="Alerts"
            dialogClassName="oac-alerts"
        >
            <div className="oac-dialog__body">
                <div className="oac-tabs oac-tabs--row" role="tablist">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={scope === "SYMBOL"}
                        onClick={() => setScope("SYMBOL")}
                        className="oac-tab"
                    >
                        {upperSymbol} ({symbolCount})
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={scope === "ALL"}
                        onClick={() => setScope("ALL")}
                        className="oac-tab"
                    >
                        All stocks ({alerts.length})
                    </button>
                </div>

                {isLoading ? (
                    <p className="oac-empty">Loading alerts...</p>
                ) : visibleAlerts.length === 0 ? (
                    <p className="oac-empty">
                        No alerts {scope === "SYMBOL" ? `for ${upperSymbol}` : "yet"}.
                    </p>
                ) : (
                    <div>
                        {visibleAlerts.map((alert) => {
                            const isDifferentSymbol =
                                alert.symbol.toUpperCase() !== upperSymbol;
                            const statusLabel =
                                alert.status === "ACTIVE"
                                    ? "Active"
                                    : alert.status === "TRIGGERED"
                                    ? `Triggered${
                                          alert.triggeredPrice !== null
                                              ? ` at ${formatCurrencyINR(
                                                    alert.triggeredPrice
                                                )}`
                                              : ""
                                      }${
                                          alert.triggeredAt
                                              ? ` · ${formatRelativeTime(alert.triggeredAt)}`
                                              : ""
                                      }`
                                    : "Disabled";

                            return (
                                <div key={alert.id} className="oac-alerts__row">
                                    <div className="oac-alerts__summary">
                                        {isDifferentSymbol ? (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    onSelectSymbol?.(
                                                        alert.symbol,
                                                        alert.exchange
                                                    );
                                                    navigate(
                                                        `${APP_ROUTES.USER.WATCHLIST}?symbol=${encodeURIComponent(
                                                            alert.symbol
                                                        )}`
                                                    );
                                                    onClose();
                                                }}
                                                className="underline cursor-pointer mr-1 font-semibold"
                                            >
                                                {alert.symbol}
                                            </button>
                                        ) : (
                                            <strong className="mr-1">
                                                {alert.symbol}
                                            </strong>
                                        )}
                                        <span>
                                            · {getConditionLabel(alert.condition, true)}{" "}
                                            {formatCurrencyINR(alert.targetPrice)}
                                        </span>
                                        {alert.note ? `\n${alert.note}` : ""}
                                    </div>

                                    <p className="oac-alerts__status">{statusLabel}</p>

                                    <div className="oac-alerts__actions">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onClose();
                                                onEditAlert(alert);
                                            }}
                                            className="oac-btn"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            disabled={updateMutation.isPending}
                                            onClick={() => handleToggleStatus(alert)}
                                            className="oac-btn"
                                        >
                                            {alert.status === "ACTIVE"
                                                ? "Disable"
                                                : alert.status === "TRIGGERED"
                                                ? "Restart"
                                                : "Enable"}
                                        </button>
                                        <button
                                            type="button"
                                            disabled={deleteMutation.isPending}
                                            onClick={() => deleteMutation.mutate(alert.id)}
                                            className="oac-btn oac-btn--danger"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="oac-dialog__foot">
                <span className="oac-spacer" />
                <div className="oac-dialog__actions">
                    <button
                        type="button"
                        onClick={onClose}
                        className="oac-btn"
                    >
                        Close
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            onCreateNew();
                        }}
                        className="oac-btn oac-btn--primary"
                    >
                        Create alert
                    </button>
                </div>
            </div>
        </OpenAlgoDialogShell>
    );
}
