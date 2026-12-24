import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useEscapeKey } from "@/hooks";

export interface OpenAlgoDialogShellProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    portalTarget: HTMLElement | null;
    dialogClassName?: string;
    closeDisabled?: boolean;
    children: ReactNode;
}

/**
 * Renders a dialog using openalgo-charts' native `.oac-layer` / `.oac-dialog`
 * markup inside the widget root so it inherits chart tokens and theme styling.
 */
export function OpenAlgoDialogShell({
    isOpen,
    onClose,
    title,
    portalTarget,
    dialogClassName = "",
    closeDisabled = false,
    children,
}: OpenAlgoDialogShellProps) {
    useEscapeKey(isOpen && !closeDisabled, onClose);

    if (!isOpen) return null;

    const layerContent = (
        <div
            className="oac-layer"
            onKeyDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
        >
            <div
                className="oac-scrim"
                aria-hidden="true"
                onClick={() => {
                    if (!closeDisabled) {
                        onClose();
                    }
                }}
            />
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                onClick={(e) => e.stopPropagation()}
                className={`oac-dialog ${dialogClassName}`.trim()}
            >
                <div className="oac-dialog__head">
                    <h2 className="oac-dialog__title">{title}</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={closeDisabled}
                        aria-label="Close"
                        className="oac-btn oac-btn--icon"
                    >
                        <span className="oac-glyph" aria-hidden="true">
                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" strokeWidth="2">
                                <path d="M18 6 6 18M6 6l12 12" />
                            </svg>
                        </span>
                    </button>
                </div>
                {children}
            </div>
        </div>
    );

    if (portalTarget) {
        return createPortal(layerContent, portalTarget);
    }

    return (
        <div className="oac-widget fixed inset-0 z-50" data-theme="dark">
            {layerContent}
        </div>
    );
}
