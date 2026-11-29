import { useCallback, useEffect, useState, type RefObject } from "react";

interface PrefixedDocument extends Document {
    webkitFullscreenElement?: Element | null;
    mozFullScreenElement?: Element | null;
    msFullscreenElement?: Element | null;
    webkitExitFullscreen?: () => Promise<void>;
    mozCancelFullScreen?: () => Promise<void>;
    msExitFullscreen?: () => Promise<void>;
}

interface PrefixedElement extends HTMLElement {
    webkitRequestFullscreen?: () => Promise<void>;
    mozRequestFullScreen?: () => Promise<void>;
    msRequestFullscreen?: () => Promise<void>;
}

function getFullscreenElement(): Element | null {
    const doc = document as PrefixedDocument;
    return (
        doc.fullscreenElement ||
        doc.webkitFullscreenElement ||
        doc.mozFullScreenElement ||
        doc.msFullscreenElement ||
        null
    );
}

/**
 * Manages native Fullscreen API state with viewport-maximization fallback,
 * Alt/Shift+F shortcut, Escape exit handling, and resize dispatch for chart canvases.
 */
export function useFullscreenMode(targetRef: RefObject<HTMLElement | null>) {
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isFallbackMaximized, setIsFallbackMaximized] = useState(false);

    const toggleFullscreen = useCallback(async () => {
        const el = targetRef.current as PrefixedElement | null;
        if (!el) return;

        if (isFallbackMaximized) {
            setIsFallbackMaximized(false);
            requestAnimationFrame(() => {
                window.dispatchEvent(new Event("resize"));
            });
            return;
        }

        const fsElement = getFullscreenElement();
        if (fsElement) {
            try {
                const doc = document as PrefixedDocument;
                if (doc.exitFullscreen) {
                    await doc.exitFullscreen();
                } else if (doc.webkitExitFullscreen) {
                    await doc.webkitExitFullscreen();
                } else if (doc.mozCancelFullScreen) {
                    await doc.mozCancelFullScreen();
                } else if (doc.msExitFullscreen) {
                    await doc.msExitFullscreen();
                }
            } catch (err) {
                console.warn("[StockChart] Error exiting native fullscreen:", err);
                setIsFullscreen(false);
            }
            return;
        }

        try {
            if (el.requestFullscreen) {
                await el.requestFullscreen();
            } else if (el.webkitRequestFullscreen) {
                await el.webkitRequestFullscreen();
            } else if (el.mozRequestFullScreen) {
                await el.mozRequestFullScreen();
            } else if (el.msRequestFullscreen) {
                await el.msRequestFullscreen();
            } else {
                setIsFallbackMaximized(true);
            }
        } catch (err) {
            console.info(
                "[StockChart] Native fullscreen unavailable/denied, falling back to viewport maximization:",
                err
            );
            setIsFallbackMaximized(true);
        }
    }, [isFallbackMaximized, targetRef]);

    useEffect(() => {
        const handleFullscreenChange = () => {
            const fsEl = getFullscreenElement();
            const active = fsEl === targetRef.current;
            setIsFullscreen(active);
            requestAnimationFrame(() => {
                window.dispatchEvent(new Event("resize"));
                setTimeout(() => {
                    window.dispatchEvent(new Event("resize"));
                }, 150);
            });
        };

        document.addEventListener("fullscreenchange", handleFullscreenChange);
        document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
        document.addEventListener("mozfullscreenchange", handleFullscreenChange);
        document.addEventListener("MSFullscreenChange", handleFullscreenChange);

        return () => {
            document.removeEventListener("fullscreenchange", handleFullscreenChange);
            document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
            document.removeEventListener("mozfullscreenchange", handleFullscreenChange);
            document.removeEventListener("MSFullscreenChange", handleFullscreenChange);
        };
    }, [targetRef]);

    useEffect(() => {
        if (!isFallbackMaximized) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setIsFallbackMaximized(false);
                requestAnimationFrame(() => {
                    window.dispatchEvent(new Event("resize"));
                });
            }
        };

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", handleKeyDown);
        requestAnimationFrame(() => {
            window.dispatchEvent(new Event("resize"));
        });

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener("keydown", handleKeyDown);
            requestAnimationFrame(() => {
                window.dispatchEvent(new Event("resize"));
            });
        };
    }, [isFallbackMaximized]);

    useEffect(() => {
        const handleGlobalShortcuts = (e: KeyboardEvent) => {
            const isTargetEditable =
                e.target instanceof HTMLInputElement ||
                e.target instanceof HTMLTextAreaElement ||
                (e.target instanceof HTMLElement && e.target.isContentEditable);

            if (!isTargetEditable && (e.altKey || e.shiftKey) && (e.key === "f" || e.key === "F")) {
                e.preventDefault();
                void toggleFullscreen();
            }
        };

        window.addEventListener("keydown", handleGlobalShortcuts);
        return () => {
            window.removeEventListener("keydown", handleGlobalShortcuts);
        };
    }, [toggleFullscreen]);

    return {
        isMaximized: isFullscreen || isFallbackMaximized,
        isFallbackMaximized,
        toggleFullscreen,
    };
}
