import React, { useId } from 'react';
import { ModalShell } from './ModalShell';

interface ConfirmModalProps {
    isOpen: boolean;
    title: string;
    message: React.ReactNode;
    confirmText: string;
    cancelText?: string;
    confirmButtonVariant?: 'danger' | 'success' | 'primary';
    onConfirm: () => void;
    onCancel: () => void;
}

export function ConfirmModal({
    isOpen,
    title,
    message,
    confirmText,
    cancelText = "Cancel",
    confirmButtonVariant = "primary",
    onConfirm,
    onCancel,
}: ConfirmModalProps) {
    const titleId = useId();

    const variantClasses = {
        danger: "bg-red/10 text-red border-red/20 hover:bg-red/20",
        success: "bg-green/10 text-green border-green/20 hover:bg-green/20",
        primary: "bg-primary-green text-panel hover:bg-primary-green/90 border-transparent",
    };

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onCancel}
            ariaLabelledBy={titleId}
            closeOnBackdropClick={false}
            zIndexClassName="z-[100]"
            backdropClassName="bg-black/60 backdrop-blur-sm"
            panelClassName="bg-panel border border-border-muted rounded-xl p-6 max-w-sm shadow-2xl animate-in fade-in zoom-in-95 duration-150"
        >
            <h3 id={titleId} className="text-lg font-semibold text-dash-text mb-2">
                {title}
            </h3>
            <div className="text-sm text-dash-text-muted mb-6">
                {message}
            </div>
            <div className="flex items-center justify-end gap-3">
                <button
                    type="button"
                    onClick={onCancel}
                    className="px-4 py-2 rounded-lg text-sm font-medium text-dash-text-muted hover:text-dash-text hover:bg-panel-2 transition-colors border border-transparent hover:border-border-muted cursor-pointer"
                >
                    {cancelText}
                </button>
                <button
                    type="button"
                    onClick={onConfirm}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer border ${variantClasses[confirmButtonVariant]}`}
                >
                    {confirmText}
                </button>
            </div>
        </ModalShell>
    );
}
