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
    const linkClass = isAdmin
        ? "text-text-secondary hover:text-text-primary"
        : "text-dash-text-muted hover:text-dash-text";

    return (
        <ModalShell
            isOpen={Boolean(imageUrl)}
            onClose={onClose}
            ariaLabel="Attachment preview"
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
                        <div className="flex items-center gap-3">
                            <a
                                href={imageUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`text-xs font-medium inline-flex items-center gap-1 transition-colors ${linkClass}`}
                            >
                                <span>Open original</span>
                                <svg
                                    className="w-3.5 h-3.5"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    strokeWidth="2"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                                    />
                                </svg>
                            </a>
                            <ModalCloseButton onClick={onClose} ariaLabel="Close image preview" />
                        </div>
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
