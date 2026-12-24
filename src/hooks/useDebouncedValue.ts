import { useEffect, useState } from "react";

interface UseDebouncedValueOptions {
    flushEmptyString?: boolean;
}

/**
 * Debounces a rapidly changing value and optionally returns empty strings immediately
 * so clearing a search input triggers an instant query reset.
 */
export function useDebouncedValue<T>(
    value: T,
    delayMs: number = 300,
    options?: UseDebouncedValueOptions
): T {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);

    useEffect(() => {
        if (options?.flushEmptyString && value === "") {
            return;
        }

        const timer = setTimeout(() => {
            setDebouncedValue(value);
        }, delayMs);

        return () => clearTimeout(timer);
    }, [value, delayMs, options?.flushEmptyString]);

    if (options?.flushEmptyString && value === "") {
        return value;
    }

    return debouncedValue;
}
