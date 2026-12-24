import type { FC } from "react";
import { ModalCloseButton, ModalShell } from "@/components/ui";

interface ImageLightboxModalProps {
    imageUrl: string | null;
    onClose: () => void;
    variant?: "dash" | "admin";
}

export const ImageLightboxModal: FC<ImageLightboxModalProps> = ({
    imageUrl,
    onClose,
    variant = "dash",
}) => {
    const isAdmin = variant === "admin";
    const panelClass = isAdmin
        ? "max-w-4xl bg-panel border border-border-muted rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        : "max-w-4xl bg-dash-panel border border-dash-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150";
    const headerBorder = isAdmin ? "border-border-muted" : "border-dash-border";
    const titleClass = isAdmin ? "text-text-primary" : "text-dash-text";

    return (
        <ModalShell
            isOpen={Boolean(imageUrl)}
            onClose={onClose}
            ariaLabel="Attachment preview"
            zIndexClassName="z-[60]"
            panelClassName={panelClass}
        >
            {imageUrl && (
                <div>
                    <div
                        className={`flex items-center justify-between px-4 py-3 border-b ${headerBorder}`}
                    >
                        <span className={`text-xs font-semibold ${titleClass}`}>
                            Attachment Preview
                        </span>
                        <ModalCloseButton onClick={onClose} ariaLabel="Close image preview" />
                    </div>
                    <div className="p-4 flex items-center justify-center bg-black/50 max-h-[80vh] overflow-auto">
                        <img
                            src={imageUrl}
                            alt="Ticket attachment"
                            className="max-w-full max-h-[72vh] rounded-lg object-contain"
                        />
                    </div>
                </div>
            )}
        </ModalShell>
    );
};
