import { useEffect } from "react";

let activeLockCount = 0;
let previousBodyOverflow: string | null = null;

/**
 * Ref-counted body scroll lock so stacked modals/drawers never restore scrolling
 * prematurely or lose the original inline overflow style.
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
