export type QueryParamPrimitive = string | number | boolean;

export interface BuildQueryParamsOptions {
    filterSentinelKeys?: readonly string[];
}

/**
 * Builds a clean API query object by omitting empty/nullish values,
 * trimming strings, and optionally stripping `"ALL"` filter sentinels.
 */
export function buildQueryParams(
    raw: Record<string, QueryParamPrimitive | null | undefined>,
    options?: BuildQueryParamsOptions
): Record<string, QueryParamPrimitive> {
    const sentinelKeys = options?.filterSentinelKeys ? new Set(options.filterSentinelKeys) : null;
    const result: Record<string, QueryParamPrimitive> = {};

    for (const [key, value] of Object.entries(raw)) {
        if (value === undefined || value === null) continue;

        if (typeof value === "string") {
            const trimmed = value.trim();
            if (!trimmed) continue;
            if (sentinelKeys?.has(key) && (trimmed === "ALL" || trimmed === "all")) {
                continue;
            }
            result[key] = trimmed;
        } else {
            result[key] = value;
        }
    }

    return result;
}
