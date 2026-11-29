import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

export interface ModalPosition {
    x: number;
    y: number;
}

export interface UseDraggableModalOptions {
    storageKey: string;
    defaultWidth?: number;
    defaultHeight?: number;
    viewportPadding?: number;
}

const sessionPositionCache = new Map<string, ModalPosition>();

function loadSavedPosition(storageKey: string): ModalPosition | null {
    const cached = sessionPositionCache.get(storageKey);
    if (cached) return cached;

    if (typeof window === "undefined") return null;
    try {
        const saved = sessionStorage.getItem(storageKey);
        if (saved) {
            const parsed = JSON.parse(saved);
            if (typeof parsed?.x === "number" && typeof parsed?.y === "number") {
                const pos = { x: parsed.x, y: parsed.y };
                sessionPositionCache.set(storageKey, pos);
                return pos;
            }
        }
    } catch {
        /* Ignore storage errors */
    }
    return null;
}

function savePosition(storageKey: string, pos: ModalPosition): void {
    sessionPositionCache.set(storageKey, pos);
    try {
        sessionStorage.setItem(storageKey, JSON.stringify(pos));
    } catch {
        /* Ignore storage errors */
    }
}

function clampToViewport(
    pos: ModalPosition,
    width: number,
    height: number,
    padding: number
): ModalPosition {
    if (typeof window === "undefined") return pos;
    const maxX = Math.max(padding, window.innerWidth - width - padding);
    const maxY = Math.max(padding, window.innerHeight - height - padding);
    return {
        x: Math.min(maxX, Math.max(padding, pos.x)),
        y: Math.min(maxY, Math.max(padding, pos.y)),
    };
}

function computeInitialPosition(
    storageKey: string,
    defaultWidth: number,
    defaultHeight: number,
    padding: number
): ModalPosition {
    if (typeof window === "undefined") {
        return { x: 100, y: 100 };
    }

    const modalWidth = Math.min(window.innerWidth - padding * 2, defaultWidth);
    const saved = loadSavedPosition(storageKey);
    if (saved) {
        return clampToViewport(saved, modalWidth, defaultHeight, padding);
    }

    return {
        x: Math.max(padding, Math.round((window.innerWidth - modalWidth) / 2)),
        y: Math.max(20, Math.round((window.innerHeight - defaultHeight) / 2)),
    };
}

/**
 * Provides viewport-bounded pointer dragging, requestAnimationFrame positioning,
 * window resize clamping, and sessionStorage persistence for floating modals.
 */
export function useDraggableModal({
    storageKey,
    defaultWidth = 576,
    defaultHeight = 330,
    viewportPadding = 16,
}: UseDraggableModalOptions) {
    const modalRef = useRef<HTMLDivElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [position, setPosition] = useState<ModalPosition>(() =>
        computeInitialPosition(storageKey, defaultWidth, defaultHeight, viewportPadding)
    );
    const posRef = useRef<ModalPosition>(position);

    useEffect(() => {
        posRef.current = position;
    }, [position]);

    // Center on initial mount only when no prior position exists in session
    useEffect(() => {
        if (loadSavedPosition(storageKey) || !modalRef.current) return;

        const frameId = requestAnimationFrame(() => {
            if (!modalRef.current) return;
            const rect = modalRef.current.getBoundingClientRect();
            const centered = {
                x: Math.max(viewportPadding, Math.round((window.innerWidth - rect.width) / 2)),
                y: Math.max(20, Math.round((window.innerHeight - rect.height) / 2)),
            };
            posRef.current = centered;
            savePosition(storageKey, centered);
            setPosition(centered);
        });

        return () => cancelAnimationFrame(frameId);
    }, [storageKey, viewportPadding]);

    useEffect(() => {
        const handleResize = () => {
            const width = modalRef.current?.offsetWidth ?? defaultWidth;
            const height = modalRef.current?.offsetHeight ?? defaultHeight;
            const clamped = clampToViewport(posRef.current, width, height, viewportPadding);

            posRef.current = clamped;
            savePosition(storageKey, clamped);
            if (modalRef.current) {
                modalRef.current.style.left = `${clamped.x}px`;
                modalRef.current.style.top = `${clamped.y}px`;
            }
            setPosition(clamped);
        };

        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, [defaultHeight, defaultWidth, storageKey, viewportPadding]);

    useEffect(() => {
        return () => {
            if (posRef.current) {
                savePosition(storageKey, posRef.current);
            }
            document.body.style.cursor = "";
            document.body.style.userSelect = "";
        };
    }, [storageKey]);

    const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
        if (e.button !== 0) return;
        const target = e.target as HTMLElement;
        if (target.closest("button, input, select, textarea, a, label")) {
            return;
        }

        e.preventDefault();

        const startX = e.clientX;
        const startY = e.clientY;
        const startPosX = posRef.current.x;
        const startPosY = posRef.current.y;

        setIsDragging(true);
        document.body.style.cursor = "grabbing";
        document.body.style.userSelect = "none";

        let animFrameId: number | null = null;

        const onPointerMove = (moveEvent: PointerEvent) => {
            const dx = moveEvent.clientX - startX;
            const dy = moveEvent.clientY - startY;

            const width = modalRef.current?.offsetWidth ?? defaultWidth;
            const height = modalRef.current?.offsetHeight ?? defaultHeight;
            const clamped = clampToViewport(
                { x: startPosX + dx, y: startPosY + dy },
                width,
                height,
                viewportPadding
            );

            posRef.current = clamped;

            if (animFrameId !== null) {
                cancelAnimationFrame(animFrameId);
            }

            animFrameId = requestAnimationFrame(() => {
                if (modalRef.current) {
                    modalRef.current.style.left = `${clamped.x}px`;
                    modalRef.current.style.top = `${clamped.y}px`;
                }
            });
        };

        const onPointerUp = () => {
            if (animFrameId !== null) {
                cancelAnimationFrame(animFrameId);
            }
            window.removeEventListener("pointermove", onPointerMove);
            window.removeEventListener("pointerup", onPointerUp);
            window.removeEventListener("pointercancel", onPointerUp);
            document.body.style.cursor = "";
            document.body.style.userSelect = "";
            setIsDragging(false);
            const finalPos = { ...posRef.current };
            savePosition(storageKey, finalPos);
            setPosition(finalPos);
        };

        window.addEventListener("pointermove", onPointerMove);
        window.addEventListener("pointerup", onPointerUp);
        window.addEventListener("pointercancel", onPointerUp);
    };

    return {
        modalRef,
        position,
        isDragging,
        handlePointerDown,
    };
}
