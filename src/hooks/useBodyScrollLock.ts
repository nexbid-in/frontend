import { useEffect } from "react";

let activeLockCount = 0;
let previousBodyOverflow: string | null = null;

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
