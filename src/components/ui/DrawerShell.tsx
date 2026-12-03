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
 * Slide-over drawer built on top of `ModalShell` with configurable left/right placement.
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
