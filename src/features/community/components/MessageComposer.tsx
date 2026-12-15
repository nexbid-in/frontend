import {
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type FC,
    type KeyboardEvent,
} from "react";
import { formatDateTimeINR } from "@/utils";
import {
    COMMUNITY_MAX_ATTACHMENTS,
    COMMUNITY_MAX_IMAGE_SIZE_BYTES,
    COMMUNITY_MAX_MESSAGE_LENGTH,
    COMMUNITY_VALID_IMAGE_TYPES,
} from "../constants/communityMeta";
import type { SendCommunityMessageInput } from "../hooks/useCommunityChat";
import type {
    CommunityChannelDTO,
    CommunityMessageDTO,
    CommunityModerationStateDTO,
} from "../types";
import { formatUserDisplayName } from "../utils/messageFormatting";

interface PendingImage {
    id: string;
    file: File;
    previewUrl: string;
}

interface MessageComposerProps {
    channel: CommunityChannelDTO | null;
    moderation: CommunityModerationStateDTO;
    isAdmin: boolean;
    replyingTo: CommunityMessageDTO | null;
    rateLimitMessage: string | null;
    onCancelReply: () => void;
    onSendMessage: (input: SendCommunityMessageInput) => Promise<boolean>;
    onTyping: () => void;
}

export const MessageComposer: FC<MessageComposerProps> = ({
    channel,
    moderation,
    isAdmin,
    replyingTo,
    rateLimitMessage,
    onCancelReply,
    onSendMessage,
    onTyping,
}) => {
    const [body, setBody] = useState("");
    const [attachments, setAttachments] = useState<PendingImage[]>([]);
    const [attachmentError, setAttachmentError] = useState<string | null>(null);
    const [isSending, setIsSending] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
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

    const isBanned = Boolean(moderation?.isBanned);
    const isMuted = Boolean(moderation?.isMuted);
    const isReadOnlyChannel = Boolean(channel?.isReadOnly && !isAdmin);
    const isComposerBlocked = !channel || isBanned || isMuted || isReadOnlyChannel;

    const handleBodyChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
        setBody(e.target.value);
        onTyping();
    };

    const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
        setAttachmentError(null);
        const files = Array.from(e.target.files ?? []);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
        if (files.length === 0) return;

        const remaining = COMMUNITY_MAX_ATTACHMENTS - attachments.length;
        if (files.length > remaining) {
            setAttachmentError(
                `You can attach up to ${COMMUNITY_MAX_ATTACHMENTS} images per message.`
            );
        }

        const next: PendingImage[] = [];
        for (const file of files.slice(0, Math.max(0, remaining))) {
            if (!COMMUNITY_VALID_IMAGE_TYPES.includes(file.type)) {
                setAttachmentError("Only PNG, JPG, and WebP images are supported.");
                continue;
            }
            if (file.size > COMMUNITY_MAX_IMAGE_SIZE_BYTES) {
                setAttachmentError("Each image must be smaller than 5MB.");
                continue;
            }
            next.push({
                id: `${file.name}-${Date.now()}-${Math.random()}`,
                file,
                previewUrl: URL.createObjectURL(file),
            });
        }

        if (next.length > 0) {
            setAttachments((prev) => [...prev, ...next]);
        }
    };

    const removeAttachment = (id: string) => {
        setAttachmentError(null);
        setAttachments((prev) => {
            const target = prev.find((item) => item.id === id);
            if (target?.previewUrl.startsWith("blob:")) {
                URL.revokeObjectURL(target.previewUrl);
            }
            return prev.filter((item) => item.id !== id);
        });
    };

    const handleSubmit = async () => {
        const trimmed = body.trim();
        if ((!trimmed && attachments.length === 0) || isSending || isComposerBlocked) {
            return;
        }
        if (trimmed.length > COMMUNITY_MAX_MESSAGE_LENGTH) return;

        setIsSending(true);

        const ok = await onSendMessage({
            body: trimmed,
            parentMessageId: replyingTo?.id ?? null,
            files: attachments.map((a) => a.file),
        });

        setIsSending(false);

        if (ok) {
            setBody("");
            attachments.forEach((item) => {
                if (item.previewUrl.startsWith("blob:")) {
                    URL.revokeObjectURL(item.previewUrl);
                }
            });
            setAttachments([]);
            setAttachmentError(null);
            onCancelReply();
        }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void handleSubmit();
        }
    };

    return (
        <div className="px-3 sm:px-6 pb-3.5 pt-2 shrink-0">
            <div className="max-w-5xl mx-auto w-full space-y-2 relative">
                {rateLimitMessage && (
                    <div className="px-3 py-2 rounded-xl bg-amber-500/12 border border-amber-500/30 text-xs text-amber-400 flex items-center gap-2">
                        <svg
                            className="w-4 h-4 shrink-0"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="2"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                            />
                        </svg>
                        <span>{rateLimitMessage}</span>
                    </div>
                )}

                {isBanned ? (
                    <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400 flex items-start gap-2.5">
                        <svg
                            className="w-4 h-4 shrink-0 mt-0.5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="2"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M18.364 18.364A9 9 0 0 0 5.636 5.636m12.728 12.728A9 9 0 0 1 5.636 5.636m12.728 12.728L5.636 5.636"
                            />
                        </svg>
                        <div>
                            <p className="font-semibold">
                                You are banned from posting in Community Chat.
                            </p>
                            {moderation.reason && (
                                <p className="text-rose-300/80 mt-0.5">
                                    Reason: {moderation.reason}
                                </p>
                            )}
                        </div>
                    </div>
                ) : isMuted ? (
                    <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-400 flex items-start gap-2.5">
                        <svg
                            className="w-4 h-4 shrink-0 mt-0.5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="2"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
                            />
                        </svg>
                        <div>
                            <p className="font-semibold">
                                You are temporarily muted
                                {moderation.mutedUntil
                                    ? ` until ${formatDateTimeINR(moderation.mutedUntil)}`
                                    : ""}
                                .
                            </p>
                            {moderation.reason && (
                                <p className="text-amber-300/85 mt-0.5">
                                    Reason: {moderation.reason}
                                </p>
                            )}
                        </div>
                    </div>
                ) : isReadOnlyChannel ? (
                    <div className="p-3.5 rounded-2xl bg-dash-panel border border-dash-border text-xs text-dash-text-muted flex items-center gap-2.5">
                        <svg
                            className="w-4 h-4 text-amber-400 shrink-0"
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
                        <span>
                            This announcement channel is read-only. Only admins can post
                            here.
                        </span>
                    </div>
                ) : (
                    <div className="rounded-2xl bg-dash-panel border border-dash-border focus-within:border-primary-green/60 shadow-lg transition-colors overflow-hidden">
                        {/* Reply strip */}
                        {replyingTo && (
                            <div className="px-3.5 py-2 bg-dash-panel-2/80 border-b border-dash-border flex items-center justify-between gap-2 text-xs">
                                <div className="min-w-0 flex items-center gap-1.5">
                                    <span className="text-primary-green font-semibold shrink-0">
                                        Replying to{" "}
                                        {formatUserDisplayName(replyingTo.sender)}
                                    </span>
                                    <span className="text-dash-text-muted truncate">
                                        · {replyingTo.body || "Attachment"}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={onCancelReply}
                                    aria-label="Cancel reply"
                                    className="p-0.5 text-dash-text-muted hover:text-dash-text cursor-pointer"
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
                                            d="M6 18L18 6M6 6l12 12"
                                        />
                                    </svg>
                                </button>
                            </div>
                        )}

                        {/* Attachment previews */}
                        {attachments.length > 0 && (
                            <div className="px-3.5 pt-3 flex flex-wrap gap-2">
                                {attachments.map((item) => (
                                    <div
                                        key={item.id}
                                        className="relative w-14 h-14 rounded-xl overflow-hidden border border-dash-border bg-dash-panel-2"
                                    >
                                        <img
                                            src={item.previewUrl}
                                            alt={item.file.name}
                                            className="w-full h-full object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeAttachment(item.id)}
                                            disabled={isSending}
                                            aria-label={`Remove ${item.file.name}`}
                                            className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/80 text-white flex items-center justify-center hover:bg-rose-600 cursor-pointer"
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
                        )}

                        <div className="px-3.5 pt-2.5 pb-1.5">
                            <textarea
                                value={body}
                                onChange={handleBodyChange}
                                onKeyDown={handleKeyDown}
                                disabled={isSending}
                                maxLength={COMMUNITY_MAX_MESSAGE_LENGTH}
                                rows={2}
                                placeholder={`Message #${channel?.name ?? "community"}`}
                                className="w-full bg-transparent text-[13px] text-dash-text placeholder:text-dash-text-muted/75 focus:outline-none resize-none max-h-32"
                            />

                            {attachmentError && (
                                <p className="text-[11px] text-rose-400 pt-1">
                                    {attachmentError}
                                </p>
                            )}
                        </div>

                        <div className="px-3 py-2 bg-dash-panel-2/45 border-t border-dash-border/70 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={
                                        isSending ||
                                        attachments.length >= COMMUNITY_MAX_ATTACHMENTS
                                    }
                                    title={`Attach up to ${COMMUNITY_MAX_ATTACHMENTS} images`}
                                    aria-label="Attach image"
                                    className="p-1.5 rounded-lg text-dash-text-muted hover:text-dash-text hover:bg-dash-panel transition-colors disabled:opacity-40 cursor-pointer"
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
                                </button>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/png,image/jpeg,image/jpg,image/webp"
                                    multiple
                                    className="hidden"
                                    onChange={handleFileSelect}
                                />
                            </div>

                            <div className="flex items-center gap-3">
                                <span
                                    className={`text-[11px] tabular-nums ${
                                        body.length > COMMUNITY_MAX_MESSAGE_LENGTH - 150
                                            ? "text-amber-400"
                                            : "text-dash-text-muted/80"
                                    }`}
                                >
                                    {body.length}/{COMMUNITY_MAX_MESSAGE_LENGTH}
                                </span>

                                <button
                                    type="button"
                                    onClick={() => void handleSubmit()}
                                    disabled={
                                        isSending ||
                                        (!body.trim() && attachments.length === 0)
                                    }
                                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shadow-xs"
                                >
                                    <span>{isSending ? "Sending..." : "Send"}</span>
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
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
