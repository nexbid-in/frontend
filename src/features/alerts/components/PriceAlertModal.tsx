import { useState, type FormEvent } from "react";
import { formatCurrencyINR } from "@/utils";
import {
    useCreatePriceAlertMutation,
    useUpdatePriceAlertMutation,
} from "../hooks/usePriceAlerts";
import type { PriceAlertCondition, PriceAlertDTO } from "../types";
import {
    getDefaultConditionForPrices,
    PRICE_ALERT_CONDITION_OPTIONS,
} from "../utils/alertHelpers";
import { OpenAlgoDialogShell } from "./OpenAlgoDialogShell";

export interface PriceAlertModalProps {
    isOpen: boolean;
    onClose: () => void;
    onReturnToAlerts?: () => void;
    portalTarget: HTMLElement | null;
    symbol: string;
    exchange?: string;
    currentPrice: number | null;
    initialTargetPrice?: number | null;
    editingAlert?: PriceAlertDTO | null;
}

function PriceAlertModalContent({
    onClose,
    onReturnToAlerts,
    portalTarget,
    symbol,
    exchange = "NSE",
    currentPrice,
    initialTargetPrice,
    editingAlert,
}: PriceAlertModalProps) {
    const createMutation = useCreatePriceAlertMutation();
    const updateMutation = useUpdatePriceAlertMutation();

    const seedPrice =
        editingAlert?.targetPrice ??
        (typeof initialTargetPrice === "number" && Number.isFinite(initialTargetPrice)
            ? initialTargetPrice
            : typeof currentPrice === "number" && Number.isFinite(currentPrice)
            ? currentPrice
            : null);

    const [condition, setCondition] = useState<PriceAlertCondition>(
        () =>
            editingAlert?.condition ??
            getDefaultConditionForPrices(seedPrice, currentPrice)
    );
    const [targetPriceText, setTargetPriceText] = useState<string>(() =>
        seedPrice !== null ? seedPrice.toFixed(2) : ""
    );
    const [note, setNote] = useState<string>(() => editingAlert?.note ?? "");
    const [validationError, setValidationError] = useState<string | null>(null);

    const parsedTarget = Number(targetPriceText);
    const hasValidTarget = Number.isFinite(parsedTarget) && parsedTarget > 0;
    const isSubmitting = createMutation.isPending || updateMutation.isPending;
    const isEditing = Boolean(editingAlert);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!hasValidTarget) {
            setValidationError("Enter a valid target price greater than 0.");
            return;
        }

        const roundedPrice = Math.round(parsedTarget * 100) / 100;
        const trimmedNote = note.trim();

        try {
            if (editingAlert) {
                await updateMutation.mutateAsync({
                    alertId: editingAlert.id,
                    payload: {
                        condition,
                        targetPrice: roundedPrice,
                        note: trimmedNote || null,
                        status:
                            editingAlert.status === "TRIGGERED"
                                ? "ACTIVE"
                                : editingAlert.status,
                    },
                });
            } else {
                await createMutation.mutateAsync({
                    symbol: symbol.toUpperCase(),
                    exchange: exchange.toUpperCase(),
                    condition,
                    targetPrice: roundedPrice,
                    ...(trimmedNote ? { note: trimmedNote } : {}),
                });
            }
            (onReturnToAlerts ?? onClose)();
        } catch {
            // Mutation toast handles error feedback
        }
    };

    return (
        <OpenAlgoDialogShell
            isOpen
            onClose={onClose}
            portalTarget={portalTarget}
            title={isEditing ? "Edit alert" : "Create alert"}
            dialogClassName="oac-alert-editor"
            closeDisabled={isSubmitting}
        >
            <form onSubmit={(e) => void handleSubmit(e)} noValidate>
                <div className="oac-dialog__body">
                    <p className="oac-alert-context">
                        {symbol.toUpperCase()} / {exchange.toUpperCase()}
                        {typeof currentPrice === "number" && currentPrice > 0
                            ? ` / LTP ${formatCurrencyINR(currentPrice)}`
                            : ""}
                    </p>

                    <div className="oac-form">
                        <div className="oac-row">
                            <label
                                htmlFor="oac-price-alert-condition"
                                className="oac-row__label"
                            >
                                Condition
                            </label>
                            <div className="oac-row__ctl">
                                <select
                                    id="oac-price-alert-condition"
                                    value={condition}
                                    onChange={(e) =>
                                        setCondition(e.target.value as PriceAlertCondition)
                                    }
                                >
                                    {PRICE_ALERT_CONDITION_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="oac-row">
                            <label
                                htmlFor="oac-price-alert-target"
                                className="oac-row__label"
                            >
                                Target price
                            </label>
                            <div className="oac-row__ctl">
                                <input
                                    id="oac-price-alert-target"
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    autoFocus
                                    value={targetPriceText}
                                    onChange={(e) => {
                                        setTargetPriceText(e.target.value);
                                        setValidationError(null);
                                    }}
                                />
                            </div>
                        </div>

                        <div className="oac-row">
                            <label
                                htmlFor="oac-price-alert-note"
                                className="oac-row__label"
                            >
                                Message
                            </label>
                            <div className="oac-row__ctl">
                                <input
                                    id="oac-price-alert-note"
                                    type="text"
                                    maxLength={120}
                                    value={note}
                                    onChange={(e) => setNote(e.target.value)}
                                    placeholder="Optional"
                                />
                            </div>
                        </div>
                    </div>

                    {validationError && (
                        <p className="oac-alert-error">{validationError}</p>
                    )}

                    <p className="oac-alert-help">
                        Triggers a toast and notification alert across NexBid when the
                        target price is reached.
                    </p>
                </div>

                <div className="oac-dialog__foot">
                    <span className="oac-spacer" />
                    <div className="oac-dialog__actions">
                        <button
                            type="button"
                            onClick={onReturnToAlerts ?? onClose}
                            disabled={isSubmitting}
                            className="oac-btn"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || !hasValidTarget}
                            className="oac-btn oac-btn--primary"
                        >
                            {isSubmitting ? "Saving..." : "Save"}
                        </button>
                    </div>
                </div>
            </form>
        </OpenAlgoDialogShell>
    );
}

export function PriceAlertModal(props: PriceAlertModalProps) {
    if (!props.isOpen) return null;
    const formKey = `${props.symbol}-${props.editingAlert?.id ?? "new"}-${props.initialTargetPrice ?? "cur"}`;
    return <PriceAlertModalContent key={formKey} {...props} />;
}
