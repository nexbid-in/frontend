import { useEffect, useId, useRef } from "react";

// LIFO stack ensures pressing Escape only dismisses the topmost active overlay.
const activeEscapeStack: string[] = [];

/**
 * Registers an Escape key listener scoped to the topmost enabled overlay.
 */
export function useEscapeKey(enabled: boolean, onEscape: () => void): void {
    const id = useId();
    const onEscapeRef = useRef(onEscape);

    useEffect(() => {
        onEscapeRef.current = onEscape;
    }, [onEscape]);

    useEffect(() => {
        if (!enabled || typeof document === "undefined") return;

        activeEscapeStack.push(id);

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape" || event.defaultPrevented) return;
            const topId = activeEscapeStack[activeEscapeStack.length - 1];
            if (topId !== id) return;

            event.preventDefault();
            onEscapeRef.current();
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            const idx = activeEscapeStack.lastIndexOf(id);
            if (idx !== -1) {
                activeEscapeStack.splice(idx, 1);
            }
        };
    }, [enabled, id]);
}
