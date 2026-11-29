import { useEffect, useId, useRef } from "react";

// Tracks nested overlays in LIFO order so Escape closes only the topmost active layer
const activeEscapeStack: string[] = [];

/**
 * Listens for Escape key presses while `enabled` and invokes `onEscape`
 * only when this overlay is the topmost entry on the active stack.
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
