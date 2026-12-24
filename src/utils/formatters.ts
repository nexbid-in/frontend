const INR_DECIMAL_FORMATTER = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

export function formatINR(val: number | null | undefined): string {
    if (val === null || val === undefined || isNaN(val)) {
        return "0.00";
    }
    return INR_DECIMAL_FORMATTER.format(val);
}

/**
 * Formats a number in compact Indian units (`k`, `L`, `Cr`) with 2 decimals.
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

export function formatSignedINR(val: number): string {
    const absFormatted = INR_DECIMAL_FORMATTER.format(Math.abs(val));
    return val >= 0 ? `+₹${absFormatted}` : `-₹${absFormatted}`;
}

export function formatSignedPercent(pct: number): string {
    return pct >= 0 ? `+${pct.toFixed(2)}%` : `${pct.toFixed(2)}%`;
}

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
