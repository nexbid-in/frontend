import { useState, type FC, type FormEvent, type KeyboardEvent } from "react";
import { Spinner } from "@/components/ui";
import { ADMIN_REPLY_NEXT_STATUS_OPTIONS } from "../constants/ticketMeta";
import {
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

    const isClosed = status === "CLOSED";
    const isAdmin = variant === "admin";

    if (isClosed) {
        return (
            <div
                className={`rounded-xl border p-3 flex items-center gap-2.5 text-xs ${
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

        try {
            await onSubmit({
                body: trimmed,
                files: attachments.map((a) => a.file),
                nextStatus: showNextStatusSelector ? nextStatus : undefined,
            });
            setBody("");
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

    const wrapperClass = isAdmin
        ? "rounded-xl border border-border-muted bg-panel focus-within:border-primary-green/60 transition-colors overflow-hidden"
        : "rounded-xl border border-dash-border bg-dash-panel focus-within:border-primary-green/60 transition-colors overflow-hidden";

    const textareaClass = isAdmin
        ? "w-full bg-transparent px-3.5 pt-3 pb-2 text-xs sm:text-[13px] text-text-primary placeholder:text-text-secondary/60 focus:outline-none resize-none"
        : "w-full bg-transparent px-3.5 pt-3 pb-2 text-xs sm:text-[13px] text-dash-text placeholder:text-dash-text-muted/60 focus:outline-none resize-none";

    const footerClass = isAdmin
        ? "px-3 py-2 border-t border-border-muted/60 bg-panel-2/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
        : "px-3 py-2 border-t border-dash-border/60 bg-dash-panel-2/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5";

    const selectClass =
        "bg-panel border border-border-muted rounded-md px-2 py-1 text-xs text-text-primary focus:outline-none focus:border-primary-green cursor-pointer";

    const mutedText = isAdmin ? "text-text-secondary" : "text-dash-text-muted";

    return (
        <form onSubmit={handleFormSubmit} className={wrapperClass}>
            <textarea
                value={body}
                onChange={(e) => {
                    setBody(e.target.value);
                    if (validationError) setValidationError(null);
                }}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                maxLength={MAX_BODY_CHARS}
                disabled={isSubmitting}
                rows={2}
                className={textareaClass}
            />

            {(validationError || attachments.length > 0) && (
                <div className="px-3.5 pb-2.5 space-y-2">
                    {validationError && (
                        <p className="text-xs text-rose-400">{validationError}</p>
                    )}
                    {attachments.length > 0 && (
                        <TicketAttachmentUploader
                            attachments={attachments}
                            onChange={setAttachments}
                            disabled={isSubmitting}
                            variant={variant}
                            compact
                        />
                    )}
                </div>
            )}

            <div className={footerClass}>
                <div className="flex items-center gap-2.5 flex-wrap">
                    {attachments.length === 0 && (
                        <TicketAttachmentUploader
                            attachments={attachments}
                            onChange={setAttachments}
                            disabled={isSubmitting}
                            variant={variant}
                            compact
                        />
                    )}

                    {showNextStatusSelector ? (
                        <label className="inline-flex items-center gap-1.5 text-xs">
                            <span className={mutedText}>Status:</span>
                            <select
                                value={nextStatus}
                                onChange={(e) =>
                                    setNextStatus(e.target.value as TicketReplyNextStatus)
                                }
                                disabled={isSubmitting}
                                className={selectClass}
                            >
                                {ADMIN_REPLY_NEXT_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    ) : (
                        <span className={`text-[11px] hidden sm:inline ${mutedText}`}>
                            Ctrl+Enter to send
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto">
                    <span className={`text-[11px] tabular-nums ${mutedText}`}>
                        {body.length}/{MAX_BODY_CHARS}
                    </span>

                    <button
                        type="submit"
                        disabled={isSubmitting || !body.trim()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? (
                            <>
                                <Spinner size="sm" />
                                <span>Sending...</span>
                            </>
                        ) : (
                            <>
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
                                <span>Send Reply</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </form>
    );
};
