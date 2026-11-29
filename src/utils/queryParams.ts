export type QueryParamPrimitive = string | number | boolean;

export interface BuildQueryParamsOptions {
    filterSentinelKeys?: readonly string[];
}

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
