import { useRef, useState, type ChangeEvent, type FC, type FormEvent, type KeyboardEvent } from "react";
import { Spinner } from "@/components/ui";
import { ADMIN_REPLY_NEXT_STATUS_OPTIONS } from "../constants/ticketMeta";
import {
    TicketAttachmentPreviews,
    TicketAttachmentUploader,
    type PendingTicketAttachment,
} from "./TicketAttachmentUploader";
import type { TicketReplyNextStatus, TicketStatus } from "../types";

interface TicketReplyComposerProps {
    status: TicketStatus;
    isSubmitting: boolean;
    variant?: "dash" | "admin";
    showNextStatusSelector?: boolean;
    closedBannerText?: string;
    placeholder?: string;
    onSubmit: (payload: {
        body: string;
        files: File[];
        nextStatus?: TicketReplyNextStatus;
    }) => Promise<void>;
}

const MAX_BODY_CHARS = 4000;
const MAX_TEXTAREA_HEIGHT_PX = 120;

export const TicketReplyComposer: FC<TicketReplyComposerProps> = ({
    status,
    isSubmitting,
    variant = "dash",
    showNextStatusSelector = false,
    closedBannerText = "This ticket is closed. Replies are disabled.",
    placeholder = "Write your reply...",
    onSubmit,
}) => {
    const [body, setBody] = useState("");
    const [attachments, setAttachments] = useState<PendingTicketAttachment[]>([]);
    const [nextStatus, setNextStatus] = useState<TicketReplyNextStatus>("WAITING_ON_USER");
    const [validationError, setValidationError] = useState<string | null>(null);
    const [attachmentError, setAttachmentError] = useState<string | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const isClosed = status === "CLOSED";
    const isAdmin = variant === "admin";

    if (isClosed) {
        return (
            <div
                className={`rounded-xl border px-3.5 py-2.5 flex items-center gap-2.5 text-xs ${
                    isAdmin
                        ? "bg-panel-2/60 border-border-muted text-text-secondary"
                        : "bg-dash-panel-2/70 border-dash-border text-dash-text-muted"
                }`}
            >
                <svg
                    className="w-4 h-4 shrink-0 text-zinc-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth="2"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
                    />
                </svg>
                <span>{closedBannerText}</span>
            </div>
        );
    }

    const resizeTextarea = (el: HTMLTextAreaElement | null) => {
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT_PX)}px`;
    };

    const handleTextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
        setBody(e.target.value);
        if (validationError) setValidationError(null);
        resizeTextarea(e.target);
    };

    const handleRemoveAttachment = (id: string) => {
        setAttachmentError(null);
        const target = attachments.find((a) => a.id === id);
        if (target && target.previewUrl.startsWith("blob:")) {
            URL.revokeObjectURL(target.previewUrl);
        }
        setAttachments(attachments.filter((a) => a.id !== id));
    };

    const submitReply = async () => {
        const trimmed = body.trim();
        if (!trimmed) {
            setValidationError("Please enter a message before sending.");
            return;
        }
        if (trimmed.length > MAX_BODY_CHARS) {
            setValidationError(`Message cannot exceed ${MAX_BODY_CHARS} characters.`);
            return;
        }
        setValidationError(null);
        setAttachmentError(null);

        try {
            await onSubmit({
                body: trimmed,
                files: attachments.map((a) => a.file),
                nextStatus: showNextStatusSelector ? nextStatus : undefined,
            });
            setBody("");
            if (textareaRef.current) {
                textareaRef.current.style.height = "auto";
            }
            attachments.forEach((a) => {
                if (a.previewUrl.startsWith("blob:")) {
                    URL.revokeObjectURL(a.previewUrl);
                }
            });
            setAttachments([]);
        } catch {
            // Error toast handled by mutation hook
        }
    };

    const handleFormSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!isSubmitting) {
            void submitReply();
        }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !isSubmitting) {
            e.preventDefault();
            void submitReply();
        }
    };

    const barClass = isAdmin
        ? "flex items-end gap-2 rounded-xl border border-border-muted bg-panel px-2 py-1.5 focus-within:border-primary-green/60 transition-colors"
        : "flex items-end gap-2 rounded-xl border border-dash-border bg-dash-panel px-2 py-1.5 focus-within:border-primary-green/60 transition-colors";

    const textareaClass = isAdmin
        ? "flex-1 min-w-0 bg-transparent py-1.5 px-1 text-[13px] leading-snug text-text-primary placeholder:text-text-secondary/60 focus:outline-none resize-none max-h-[120px] overflow-y-auto custom-scrollbar"
        : "flex-1 min-w-0 bg-transparent py-1.5 px-1 text-[13px] leading-snug text-dash-text placeholder:text-dash-text-muted/60 focus:outline-none resize-none max-h-[120px] overflow-y-auto custom-scrollbar";

    const selectClass =
        "h-8 bg-panel-2 border border-border-muted rounded-lg px-2 text-[11px] font-medium text-text-primary focus:outline-none focus:border-primary-green cursor-pointer shrink-0";

    const mutedText = isAdmin ? "text-text-secondary" : "text-dash-text-muted";
    const displayedError = validationError || attachmentError;

    return (
        <form onSubmit={handleFormSubmit} className="space-y-2">
            {(attachments.length > 0 || displayedError) && (
                <div className="space-y-1.5 px-0.5">
                    <TicketAttachmentPreviews
                        attachments={attachments}
                        onRemove={handleRemoveAttachment}
                        disabled={isSubmitting}
                        variant={variant}
                        compact
                    />
                    {displayedError && (
                        <p className="text-[11px] text-rose-400">{displayedError}</p>
                    )}
                </div>
            )}

            <div className={barClass}>
                <TicketAttachmentUploader
                    attachments={attachments}
                    onChange={setAttachments}
                    disabled={isSubmitting}
                    variant={variant}
                    iconOnly
                    hidePreviews
                    onError={setAttachmentError}
                />

                <textarea
                    ref={textareaRef}
                    value={body}
                    onChange={handleTextChange}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    maxLength={MAX_BODY_CHARS}
                    disabled={isSubmitting}
                    rows={1}
                    className={textareaClass}
                />

                <div className="flex items-center gap-1.5 shrink-0">
                    {body.length > 0 && !showNextStatusSelector && (
                        <span
                            className={`text-[10px] tabular-nums px-1 hidden sm:inline ${mutedText}`}
                        >
                            {body.length}/{MAX_BODY_CHARS}
                        </span>
                    )}

                    {showNextStatusSelector && (
                        <select
                            value={nextStatus}
                            onChange={(e) =>
                                setNextStatus(e.target.value as TicketReplyNextStatus)
                            }
                            disabled={isSubmitting}
                            aria-label="Status after reply"
                            className={selectClass}
                        >
                            {ADMIN_REPLY_NEXT_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    )}

                    <button
                        type="submit"
                        disabled={isSubmitting || !body.trim()}
                        title="Send reply (Ctrl+Enter)"
                        className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? (
                            <Spinner size="sm" />
                        ) : (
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
                                    d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5"
                                />
                            </svg>
                        )}
                        <span>{isSubmitting ? "Sending" : "Send"}</span>
                    </button>
                </div>
            </div>
        </form>
    );
};
