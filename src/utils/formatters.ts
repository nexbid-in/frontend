const INR_DECIMAL_FORMATTER = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

/**
 * Formats a numeric price or amount using Indian comma grouping and 2 decimals (without ₹ symbol).
 */
export function formatINR(val: number | null | undefined): string {
    if (val === null || val === undefined || isNaN(val)) {
        return "0.00";
    }
    return INR_DECIMAL_FORMATTER.format(val);
}

/**
 * Formats a numeric value into compact Indian metric notation:
 * e.g. +1.77L, 6.06k, +20.58k, -2.56k
 */
export function formatCompactINRMetric(
    val: number | null | undefined,
    showPlusSign: boolean = false
): string {
    if (val === null || val === undefined || isNaN(val)) {
        return "0.00";
    }

    const isNegative = val < 0;
    const absVal = Math.abs(val);

    let formatted: string;
    if (absVal >= 10000000) {
        formatted = `${(absVal / 10000000).toFixed(2)}Cr`;
    } else if (absVal >= 100000) {
        formatted = `${(absVal / 100000).toFixed(2)}L`;
    } else if (absVal >= 1000) {
        formatted = `${(absVal / 1000).toFixed(2)}k`;
    } else {
        formatted = absVal.toFixed(2);
    }

    if (isNegative) {
        return `-${formatted}`;
    }
    if (showPlusSign && val > 0) {
        return `+${formatted}`;
    }
    return formatted;
}

/**
 * Formats a numeric value into standard Indian Currency (INR).
 * Explicitly guards against double negative signs (e.g. never produces -₹-24.00).
 */
export function formatCurrencyINR(
    val: number | null | undefined,
    showPlusSign: boolean = false,
    includeRupeeSymbol: boolean = true
): string {
    if (val === null || val === undefined || isNaN(val)) {
        return includeRupeeSymbol ? "₹0.00" : "0.00";
    }

    const isNegative = val < 0;
    const formatted = INR_DECIMAL_FORMATTER.format(Math.abs(val));
    const sym = includeRupeeSymbol ? "₹" : "";

    if (isNegative) {
        return `-${sym}${formatted}`;
    }
    if (showPlusSign && val > 0) {
        return `+${sym}${formatted}`;
    }
    return `${sym}${formatted}`;
}

/**
 * Formats a numeric value with an explicit +₹ / -₹ sign (e.g. "+₹1,250.00", "-₹420.50", "+₹0.00").
 */
export function formatSignedINR(val: number): string {
    const absFormatted = INR_DECIMAL_FORMATTER.format(Math.abs(val));
    return val >= 0 ? `+₹${absFormatted}` : `-₹${absFormatted}`;
}

/**
 * Formats a percentage with an explicit +/- sign and 2 decimals (e.g. "+2.45%", "-1.20%").
 */
export function formatSignedPercent(pct: number): string {
    return pct >= 0 ? `+${pct.toFixed(2)}%` : `${pct.toFixed(2)}%`;
}

/**
 * Formats share volume cleanly in Indian Cr / L / K units.
 */
export function formatVolume(volume: number): string {
    if (volume >= 10000000) {
        return `${(volume / 10000000).toFixed(2)} Cr`;
    }
    if (volume >= 100000) {
        return `${(volume / 100000).toFixed(2)} L`;
    }
    if (volume >= 1000) {
        return `${(volume / 1000).toFixed(2)} K`;
    }
    return volume.toLocaleString("en-IN");
}
