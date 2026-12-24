import type { Alert, AlertCondition, AlertsDocument } from "openalgo-charts";
import { formatCurrencyINR } from "@/utils";
import type { PriceAlertCondition, PriceAlertDTO, PriceAlertStatus } from "../types";

export const PRICE_ALERT_CONDITION_OPTIONS: ReadonlyArray<{
    value: PriceAlertCondition;
    label: string;
    shortLabel: string;
}> = [
    { value: "ABOVE", label: "Rises Above", shortLabel: "Above" },
    { value: "BELOW", label: "Drops Below", shortLabel: "Below" },
    { value: "CROSSING", label: "Crossing", shortLabel: "Crossing" },
];

export function getConditionLabel(condition: PriceAlertCondition, short = false): string {
    const found = PRICE_ALERT_CONDITION_OPTIONS.find((opt) => opt.value === condition);
    if (!found) return condition;
    return short ? found.shortLabel : found.label;
}

export function getDefaultConditionForPrices(
    targetPrice: number | null | undefined,
    currentPrice: number | null | undefined
): PriceAlertCondition {
    if (
        typeof targetPrice === "number" &&
        Number.isFinite(targetPrice) &&
        typeof currentPrice === "number" &&
        Number.isFinite(currentPrice) &&
        currentPrice > 0
    ) {
        if (targetPrice > currentPrice) return "ABOVE";
        if (targetPrice < currentPrice) return "BELOW";
    }
    return "CROSSING";
}

export function getAlertStatusBadge(status: PriceAlertStatus): {
    label: string;
    className: string;
} {
    switch (status) {
        case "ACTIVE":
            return {
                label: "Active",
                className:
                    "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25",
            };
        case "TRIGGERED":
            return {
                label: "Triggered",
                className:
                    "bg-amber-500/15 text-amber-400 border border-amber-500/25",
            };
        case "DISABLED":
        default:
            return {
                label: "Paused",
                className: "bg-dash-panel-2 text-dash-text-muted border border-dash-border",
            };
    }
}

export function toOpenAlgoCondition(condition: PriceAlertCondition): AlertCondition {
    switch (condition) {
        case "ABOVE":
            return "crossingUp";
        case "BELOW":
            return "crossingDown";
        case "CROSSING":
        default:
            return "crossing";
    }
}

export function toOpenAlgoAlertsDocument(
    alerts: PriceAlertDTO[],
    activeSymbol: string,
    activeExchange: string
): AlertsDocument {
    const targetSym = activeSymbol.toUpperCase();
    const mapped: Alert[] = alerts
        .filter(
            (a) =>
                a.symbol.toUpperCase() === targetSym &&
                a.status === "ACTIVE" &&
                Number.isFinite(a.targetPrice)
        )
        .map((a) => ({
            id: a.id,
            source: { kind: "price", price: a.targetPrice },
            condition: toOpenAlgoCondition(a.condition),
            policy: "onTouch",
            repeat: "once",
            state: "armed",
            title:
                a.note?.trim() ||
                `${getConditionLabel(a.condition, true)} ${formatCurrencyINR(a.targetPrice)}`,
            message: a.note ?? undefined,
            cooldownSeconds: 0,
            scope: {
                symbol: targetSym,
                exchange: (a.exchange || activeExchange).toUpperCase(),
            },
        }));

    return { version: 1, alerts: mapped };
}
