import type { ReactNode } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useEscapeKey } from "@/hooks/useEscapeKey";

export interface ModalShellProps {
    isOpen: boolean;
    onClose: () => void;
    children: ReactNode;
    ariaLabelledBy?: string;
    ariaLabel?: string;
    closeOnBackdropClick?: boolean;
    closeOnEscape?: boolean;
    lockBodyScroll?: boolean;
    zIndexClassName?: string;
    backdropClassName?: string;
    containerClassName?: string;
    panelClassName?: string;
}

/**
 * Shared accessible modal backdrop and dialog shell with Escape-key stacking
 * and ref-counted body scroll locking.
 */
export function ModalShell({
    isOpen,
    onClose,
    children,
    ariaLabelledBy,
    ariaLabel,
    closeOnBackdropClick = true,
    closeOnEscape = true,
    lockBodyScroll = true,
    zIndexClassName = "z-50",
    backdropClassName = "bg-black/70 backdrop-blur-sm",
    containerClassName = "flex items-center justify-center p-4",
    panelClassName = "max-w-md bg-dash-panel border border-dash-border rounded-xl shadow-2xl animate-in fade-in zoom-in-95 duration-150",
}: ModalShellProps) {
    useBodyScrollLock(isOpen && lockBodyScroll);
    useEscapeKey(isOpen && closeOnEscape, onClose);

    if (!isOpen) return null;

    return (
        <div className={`fixed inset-0 ${zIndexClassName} ${containerClassName}`}>
            <div
                className={`fixed inset-0 transition-opacity ${backdropClassName}`}
                onClick={() => {
                    if (closeOnBackdropClick) {
                        onClose();
                    }
                }}
                aria-hidden="true"
            />
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={ariaLabelledBy}
                aria-label={ariaLabel}
                onClick={(e) => e.stopPropagation()}
                className={`relative z-10 w-full ${panelClassName}`}
            >
                {children}
            </div>
        </div>
    );
}

interface ModalCloseButtonProps {
    onClick: () => void;
    disabled?: boolean;
    ariaLabel?: string;
    title?: string;
    className?: string;
    iconClassName?: string;
}

/**
 * Standardized close ("X") button for modal and drawer headers.
 */
export function ModalCloseButton({
    onClick,
    disabled = false,
    ariaLabel = "Close modal",
    title,
    className = "p-1.5 rounded-lg text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer disabled:opacity-50",
    iconClassName = "w-4 h-4",
}: ModalCloseButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            title={title}
            aria-label={ariaLabel}
            className={className}
        >
            <svg
                className={iconClassName}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth="2"
            >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
        </button>
    );
}
