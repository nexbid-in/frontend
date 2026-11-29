import { useEffect, useRef, type RefObject } from "react";

/**
 * Invokes `onOutsideClick` when a pointer press occurs outside `ref`.
 * Stores the callback in a ref to avoid re-subscribing document listeners on re-renders.
 */
export function useClickOutside<T extends HTMLElement>(
    ref: RefObject<T | null>,
    enabled: boolean,
    onOutsideClick: () => void
): void {
    const callbackRef = useRef(onOutsideClick);

    useEffect(() => {
        callbackRef.current = onOutsideClick;
    }, [onOutsideClick]);

    useEffect(() => {
        if (!enabled || typeof document === "undefined") return;

        const handleMouseDown = (event: MouseEvent) => {
            const target = event.target;
            if (ref.current && target instanceof Node && !ref.current.contains(target)) {
                callbackRef.current();
            }
        };

        document.addEventListener("mousedown", handleMouseDown);
        return () => document.removeEventListener("mousedown", handleMouseDown);
    }, [ref, enabled]);
}
