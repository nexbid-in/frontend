import { useEffect, useState } from "react";

interface UseDebouncedValueOptions {
    flushEmptyString?: boolean;
}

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
