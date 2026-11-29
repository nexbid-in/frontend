import { useEffect } from "react";

// Reference-counted lock so closing one stacked modal does not unlock scroll under another
let activeLockCount = 0;
let previousBodyOverflow: string | null = null;

/**
 * Locks `document.body` vertical scrolling while `locked` is true.
 */
export function useBodyScrollLock(locked: boolean): void {
    useEffect(() => {
        if (!locked || typeof document === "undefined") return;

        if (activeLockCount === 0) {
            previousBodyOverflow = document.body.style.overflow;
            document.body.style.overflow = "hidden";
        }
        activeLockCount += 1;

        return () => {
            activeLockCount = Math.max(0, activeLockCount - 1);
            if (activeLockCount === 0) {
                document.body.style.overflow = previousBodyOverflow ?? "";
                previousBodyOverflow = null;
            }
        };
    }, [locked]);
}
