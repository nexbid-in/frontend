import type { ReactNode } from "react";
import { ModalShell } from "./ModalShell";

export interface DrawerShellProps {
    isOpen: boolean;
    onClose: () => void;
    children: ReactNode;
    placement?: "left" | "right";
    ariaLabelledBy?: string;
    ariaLabel?: string;
    closeOnBackdropClick?: boolean;
    closeOnEscape?: boolean;
    lockBodyScroll?: boolean;
    zIndexClassName?: string;
    backdropClassName?: string;
    panelClassName?: string;
}

/**
 * Accessible slide-over drawer built on top of ModalShell so it inherits
 * stacked Escape-key handling and ref-counted body scroll locking.
 */
export function DrawerShell({
    placement = "right",
    panelClassName = "max-w-xl bg-panel border-l border-border-muted h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200",
    ...rest
}: DrawerShellProps) {
    const alignClass = placement === "left" ? "justify-start" : "justify-end";

    return (
        <ModalShell
            {...rest}
            containerClassName={`overflow-hidden flex ${alignClass}`}
            panelClassName={panelClassName}
        />
    );
}
