import { useEffect, useRef, useState, type ChangeEvent, type FC } from "react";
import {
    MAX_TICKET_ATTACHMENTS,
    MAX_TICKET_IMAGE_SIZE_BYTES,
    VALID_TICKET_IMAGE_TYPES,
} from "../constants/ticketMeta";
import { ImageLightboxModal } from "./ImageLightboxModal";

export interface PendingTicketAttachment {
    id: string;
    file: File;
    previewUrl: string;
}

interface TicketAttachmentPreviewsProps {
    attachments: PendingTicketAttachment[];
    onRemove: (id: string) => void;
    disabled?: boolean;
    variant?: "dash" | "admin";
    compact?: boolean;
}

export const TicketAttachmentPreviews: FC<TicketAttachmentPreviewsProps> = ({
    attachments,
    onRemove,
    disabled = false,
    variant = "dash",
    compact = false,
}) => {
    const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

    if (attachments.length === 0) return null;

    const thumbBorder =
        variant === "admin"
            ? "border-border-muted bg-panel-2 hover:border-primary-green"
            : "border-dash-border bg-dash-panel-2 hover:border-primary-green";
    const sizeClass = compact ? "w-12 h-12" : "w-16 h-16";

    return (
        <>
            <div className="flex flex-wrap gap-2">
                {attachments.map((item) => (
                    <div
                        key={item.id}
                        className={`relative group ${sizeClass} rounded-lg border overflow-hidden transition-colors ${thumbBorder}`}
                    >
                        <button
                            type="button"
                            onClick={() => setPreviewImageUrl(item.previewUrl)}
                            title="Click to verify attachment"
                            aria-label={`Preview ${item.file.name}`}
                            className="w-full h-full block cursor-pointer focus:outline-none"
                        >
                            <img
                                src={item.previewUrl}
                                alt={item.file.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-150"
                            />
                        </button>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onRemove(item.id);
                            }}
                            disabled={disabled}
                            aria-label={`Remove ${item.file.name}`}
                            className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/80 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
                        >
                            <svg
                                className="w-2.5 h-2.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="2.5"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        </button>
                    </div>
                ))}
            </div>

            <ImageLightboxModal
                imageUrl={previewImageUrl}
                onClose={() => setPreviewImageUrl(null)}
                variant={variant}
            />
        </>
    );
};

interface TicketAttachmentUploaderProps {
    attachments: PendingTicketAttachment[];
    onChange: (next: PendingTicketAttachment[]) => void;
    disabled?: boolean;
    variant?: "dash" | "admin";
    compact?: boolean;
    iconOnly?: boolean;
    hidePreviews?: boolean;
    onError?: (message: string | null) => void;
}

export const TicketAttachmentUploader: FC<TicketAttachmentUploaderProps> = ({
    attachments,
    onChange,
    disabled = false,
    variant = "dash",
    compact = false,
    iconOnly = false,
    hidePreviews = false,
    onError,
}) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const latestAttachmentsRef = useRef(attachments);

    useEffect(() => {
        latestAttachmentsRef.current = attachments;
    }, [attachments]);

    useEffect(() => {
        return () => {
            latestAttachmentsRef.current.forEach((item) => {
                if (item.previewUrl.startsWith("blob:")) {
                    URL.revokeObjectURL(item.previewUrl);
                }
            });
        };
    }, []);

    const isAdmin = variant === "admin";
    const remainingSlots = MAX_TICKET_ATTACHMENTS - attachments.length;

    const reportError = (msg: string | null) => {
        setErrorMsg(msg);
        onError?.(msg);
    };

    const handleFilesSelected = (e: ChangeEvent<HTMLInputElement>) => {
        reportError(null);
        const selected = Array.from(e.target.files ?? []);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
        if (selected.length === 0) return;

        if (selected.length > remainingSlots) {
            reportError(
                `You can attach up to ${MAX_TICKET_ATTACHMENTS} images per message.`
            );
        }

        const nextItems: PendingTicketAttachment[] = [];
        for (const file of selected.slice(0, Math.max(0, remainingSlots))) {
            if (!VALID_TICKET_IMAGE_TYPES.includes(file.type)) {
                reportError("Only JPG, PNG, or WebP screenshots are supported.");
                continue;
            }
            if (file.size > MAX_TICKET_IMAGE_SIZE_BYTES) {
                reportError("Each screenshot must be smaller than 5MB.");
                continue;
            }
            nextItems.push({
                id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
                file,
                previewUrl: URL.createObjectURL(file),
            });
        }

        if (nextItems.length > 0) {
            onChange([...attachments, ...nextItems]);
        }
    };

    const handleRemove = (id: string) => {
        reportError(null);
        const target = attachments.find((a) => a.id === id);
        if (target && target.previewUrl.startsWith("blob:")) {
            URL.revokeObjectURL(target.previewUrl);
        }
        onChange(attachments.filter((a) => a.id !== id));
    };

    const iconButtonClass = isAdmin
        ? "text-text-secondary hover:text-text-primary hover:bg-panel-2"
        : "text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2";

    const buttonClass = isAdmin
        ? "border-border-muted bg-panel-2 text-text-secondary hover:text-text-primary hover:border-primary-green/50"
        : "border-dash-border bg-dash-panel-2 text-dash-text-muted hover:text-dash-text hover:border-primary-green/50";

    const hiddenInput = (
        <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            multiple
            className="hidden"
            onChange={handleFilesSelected}
        />
    );

    if (iconOnly) {
        return (
            <>
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={disabled || remainingSlots <= 0}
                    title={
                        remainingSlots <= 0
                            ? `Max ${MAX_TICKET_ATTACHMENTS} images attached`
                            : `Attach screenshots (${attachments.length}/${MAX_TICKET_ATTACHMENTS})`
                    }
                    aria-label="Attach screenshots"
                    className={`relative w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${iconButtonClass}`}
                >
                    <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        strokeWidth="2"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
                        />
                    </svg>
                    {attachments.length > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-primary-green text-white text-[9px] font-bold flex items-center justify-center leading-none">
                            {attachments.length}
                        </span>
                    )}
                </button>
                {hiddenInput}
            </>
        );
    }

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={disabled || remainingSlots <= 0}
                    className={`inline-flex items-center gap-1.5 rounded-lg border font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-xs"
                    } ${buttonClass}`}
                >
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
                            d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
                        />
                    </svg>
                    <span>
                        {attachments.length > 0
                            ? `Attach images (${attachments.length}/${MAX_TICKET_ATTACHMENTS})`
                            : "Attach screenshots"}
                    </span>
                </button>

                {!compact && (
                    <span
                        className={`text-[11px] ${
                            isAdmin ? "text-text-secondary" : "text-dash-text-muted"
                        }`}
                    >
                        Up to {MAX_TICKET_ATTACHMENTS} images (PNG, JPG, WebP · max 5MB)
                    </span>
                )}

                {hiddenInput}
            </div>

            {!hidePreviews && (
                <TicketAttachmentPreviews
                    attachments={attachments}
                    onRemove={handleRemove}
                    disabled={disabled}
                    variant={variant}
                    compact={compact}
                />
            )}

            {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
        </div>
    );
};
