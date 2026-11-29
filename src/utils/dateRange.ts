const SHORT_MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

export const MAX_DATE_RANGE_DAYS = 365;
export const MIN_SUPPORTED_DATE = "2010-01-01";

function toValidDate(dateInput: string | Date | null | undefined): Date | null {
    if (!dateInput) return null;
    const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    return isNaN(d.getTime()) ? null : d;
}

/**
 * Formats an ISO date/time string into: "DD MMM YYYY, HH:mm:ss"
 */
export function formatTradeDateTime(dateInput: string | Date, includeSeconds: boolean = true): string {
    const d = toValidDate(dateInput);
    if (!d) return "—";

    const day = d.getDate().toString().padStart(2, "0");
    const month = SHORT_MONTHS[d.getMonth()];
    const year = d.getFullYear();
    const hours = d.getHours().toString().padStart(2, "0");
    const minutes = d.getMinutes().toString().padStart(2, "0");
    const seconds = d.getSeconds().toString().padStart(2, "0");

    return includeSeconds
        ? `${day} ${month} ${year}, ${hours}:${minutes}:${seconds}`
        : `${day} ${month} ${year}, ${hours}:${minutes}`;
}

/**
 * Formats a date/time into Indian localized date + 12-hour time (e.g. "29 Nov 2026, 10:30 am").
 */
export function formatDateTimeINR(
    dateInput: string | Date | null | undefined,
    options?: { includeSeconds?: boolean; fallback?: string }
): string {
    const fallback = options?.fallback ?? "—";
    const d = toValidDate(dateInput);
    if (!d) {
        return typeof dateInput === "string" && options?.fallback === undefined ? dateInput : fallback;
    }

    return (
        d.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        }) +
        ", " +
        d.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: options?.includeSeconds ? "2-digit" : undefined,
            hour12: true,
        })
    );
}

/**
 * Formats a date as "Nov 29, 2026" (short US month-day-year format used in profiles/admin).
 */
export function formatShortDate(
    dateInput: string | Date | null | undefined,
    fallback: string = "—"
): string {
    const d = toValidDate(dateInput);
    if (!d) return fallback;
    return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

/**
 * Splits a timestamp into separate formatted `time` and `date` strings for order tables.
 */
export function formatSplitDateTime(
    dateInput: string | Date,
    options?: { hour12?: boolean; includeYear?: boolean }
): { time: string; date: string } {
    const d = toValidDate(dateInput);
    if (!d) return { time: "—", date: "—" };

    return {
        time: d.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: options?.hour12 ?? false,
        }),
        date: d.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: options?.includeYear ? "numeric" : undefined,
        }),
    };
}

/**
 * Formats a calendar date string (YYYY-MM-DD) into: "23 Nov 2026"
 */
export function formatCalendarDate(dateStr: string): string {
    const parsed = parseIsoCalendarDate(dateStr);
    if (!parsed) return dateStr;
    return `${parsed.getDate()} ${SHORT_MONTHS[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

/**
 * Formats a Date object to "YYYY-MM-DD" for HTML date inputs.
 */
export function formatDateForInput(date: Date): string {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    return `${year}-${month}-${day}`;
}

/**
 * Strictly parses a "YYYY-MM-DD" calendar string into a local Date at midnight,
 * returning null if malformed or rolled over (e.g. "2026-02-30").
 */
export function parseIsoCalendarDate(dateStr: string): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    const parsed = new Date(year, month - 1, day);
    if (
        parsed.getFullYear() !== year ||
        parsed.getMonth() !== month - 1 ||
        parsed.getDate() !== day
    ) {
        return null;
    }
    return parsed;
}

/**
 * Returns the exact whole-day UTC difference between two "YYYY-MM-DD" strings (to - from).
 */
export function getCalendarDaysDifference(fromStr: string, toStr: string): number | null {
    const from = parseIsoCalendarDate(fromStr);
    const to = parseIsoCalendarDate(toStr);
    if (!from || !to) return null;

    const fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
    const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((toUtc - fromUtc) / 86_400_000);
}

/**
 * Adds a signed number of calendar days to a "YYYY-MM-DD" date string.
 */
export function addCalendarDays(dateStr: string, days: number): string {
    const base = parseIsoCalendarDate(dateStr);
    if (!base) return dateStr;
    const shifted = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
    return formatDateForInput(shifted);
}

export interface DateRangeValidationResult {
    isValid: boolean;
    error: string | null;
}

/**
 * Validates a report date range against calendar format, lower bound, future bound, ordering, and span cap.
 */
export function validateDateRange(
    fromDate: string,
    toDate: string,
    now: Date = new Date()
): DateRangeValidationResult {
    if (!fromDate || !toDate) {
        return { isValid: false, error: "Please select both From and To dates." };
    }

    const fromParsed = parseIsoCalendarDate(fromDate);
    const toParsed = parseIsoCalendarDate(toDate);
    if (!fromParsed || !toParsed) {
        return { isValid: false, error: "Please enter valid dates in YYYY-MM-DD format." };
    }

    const todayStr = formatDateForInput(now);

    if (fromDate < MIN_SUPPORTED_DATE || toDate < MIN_SUPPORTED_DATE) {
        return {
            isValid: false,
            error: `Dates earlier than ${MIN_SUPPORTED_DATE} are not supported.`,
        };
    }

    if (fromDate > todayStr || toDate > todayStr) {
        return { isValid: false, error: "Future dates cannot be selected." };
    }

    if (fromDate > toDate) {
        return { isValid: false, error: "From date cannot be later than To date." };
    }

    const diffDays = getCalendarDaysDifference(fromDate, toDate);
    if (diffDays === null || diffDays > MAX_DATE_RANGE_DAYS) {
        return {
            isValid: false,
            error: `Date range cannot exceed ${MAX_DATE_RANGE_DAYS} days.`,
        };
    }

    return { isValid: true, error: null };
}

export interface FyPresetRange {
    from: string;
    to: string;
    label: string;
}

/**
 * Computes Indian Financial Year (April 1 to March 31) and trailing shortcut date ranges.
 */
export function getIndianFinancialYearPresets(now: Date = new Date()): {
    currentFy: FyPresetRange;
    previousFy: FyPresetRange;
    last30Days: FyPresetRange;
    last7Days: FyPresetRange;
} {
    const year = now.getFullYear();
    const month = now.getMonth();

    const currentFyStartYear = month >= 3 ? year : year - 1;
    const currentFyEndYear = currentFyStartYear + 1;

    const currentFyStart = new Date(currentFyStartYear, 3, 1);
    const currentFyEnd = now;

    const prevFyStart = new Date(currentFyStartYear - 1, 3, 1);
    const prevFyEnd = new Date(currentFyStartYear, 2, 31);

    const last30 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
    const last7 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);

    const currentFyLabel = `FY ${currentFyStartYear.toString().slice(-2)}-${currentFyEndYear.toString().slice(-2)}`;
    const prevFyLabel = `FY ${(currentFyStartYear - 1).toString().slice(-2)}-${currentFyStartYear.toString().slice(-2)}`;

    return {
        currentFy: {
            from: formatDateForInput(currentFyStart),
            to: formatDateForInput(currentFyEnd),
            label: `Current FY (${currentFyLabel})`,
        },
        previousFy: {
            from: formatDateForInput(prevFyStart),
            to: formatDateForInput(prevFyEnd),
            label: `Previous FY (${prevFyLabel})`,
        },
        last30Days: {
            from: formatDateForInput(last30),
            to: formatDateForInput(now),
            label: "Last 30 days",
        },
        last7Days: {
            from: formatDateForInput(last7),
            to: formatDateForInput(now),
            label: "Last 7 days",
        },
    };
}
