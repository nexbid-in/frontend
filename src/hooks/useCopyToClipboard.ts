import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Copies text to the clipboard with a keyed confirmation state and unmount-safe timer cleanup.
 */
export function useCopyToClipboard(resetDelayMs: number = 2000) {
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
            }
        };
    }, []);

    const copy = useCallback(
        async (text: string, key: string = "__default__"): Promise<boolean> => {
            if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
                return false;
            }
            try {
                await navigator.clipboard.writeText(text);
                setCopiedKey(key);
                if (timerRef.current) {
                    clearTimeout(timerRef.current);
                }
                timerRef.current = setTimeout(() => {
                    setCopiedKey(null);
                    timerRef.current = null;
                }, resetDelayMs);
                return true;
            } catch {
                return false;
            }
        },
        [resetDelayMs]
    );

    return { copiedKey, copy };
}
