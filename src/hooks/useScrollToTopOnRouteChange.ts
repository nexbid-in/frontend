import { useEffect, type RefObject } from "react";
import { useLocation } from "react-router-dom";

/**
 * Resets both the scrollable layout container and window scroll position on route changes.
 */
export function useScrollToTopOnRouteChange(containerRef: RefObject<HTMLElement | null>): void {
    const { pathname, search } = useLocation();

    useEffect(() => {
        if (containerRef.current) {
            containerRef.current.scrollTo({ top: 0, behavior: "auto" });
        }
        window.scrollTo({ top: 0, behavior: "auto" });
    }, [containerRef, pathname, search]);
}
