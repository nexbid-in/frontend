import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type FC,
    type KeyboardEvent,
} from "react";
import { useClickOutside, useEscapeKey } from "@/hooks";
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
import {
    formatUserDisplayName,
    insertTextAtCursor,
} from "../utils/messageFormatting";
import { CommunityEmojiPicker } from "./CommunityEmojiPicker";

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
    onPreviewImage?: (url: string) => void;
    isJoining?: boolean;
    onJoinChannel?: () => void;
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
    onPreviewImage,
    isJoining = false,
    onJoinChannel,
}) => {
    const [body, setBody] = useState("");
    const [attachments, setAttachments] = useState<PendingImage[]>([]);
    const [attachmentError, setAttachmentError] = useState<string | null>(null);
    const [isSending, setIsSending] = useState(false);
    const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const emojiPopoverRef = useRef<HTMLDivElement>(null);
    const latestAttachmentsRef = useRef(attachments);

    const closeEmojiPicker = useCallback(() => setIsEmojiPickerOpen(false), []);
    useClickOutside(emojiPopoverRef, isEmojiPickerOpen, closeEmojiPicker);
    useEscapeKey(isEmojiPickerOpen, closeEmojiPicker);

    useEffect(() => {
        latestAttachmentsRef.current = attachments;
    }, [attachments]);

    useEffect(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
    }, [body]);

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
    const isNotJoined = Boolean(channel && !channel.isJoined);
    const isReadOnlyChannel = Boolean(channel?.isReadOnly && !isAdmin);
    const isComposerBlocked =
        !channel || isBanned || isNotJoined || isMuted || isReadOnlyChannel;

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

        setIsEmojiPickerOpen(false);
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
            setIsEmojiPickerOpen(false);
            void handleSubmit();
        }
    };

    const handleSelectEmoji = (emoji: string) => {
        const el = textareaRef.current;
        const { nextValue, nextCursor } = insertTextAtCursor(
            body,
            emoji,
            el?.selectionStart,
            el?.selectionEnd,
            COMMUNITY_MAX_MESSAGE_LENGTH
        );
        if (nextValue !== body) {
            setBody(nextValue);
            onTyping();
        }
        requestAnimationFrame(() => {
            const target = textareaRef.current;
            if (!target) return;
            target.focus();
            target.setSelectionRange(nextCursor, nextCursor);
        });
    };

    return (
        <div className="px-3 sm:px-5 pb-3 pt-2 shrink-0">
            <div
                ref={emojiPopoverRef}
                className="max-w-5xl mx-auto w-full space-y-1.5 relative"
            >
                {isEmojiPickerOpen && !isComposerBlocked && (
                    <div className="absolute bottom-full left-0 mb-2 z-40">
                        <CommunityEmojiPicker onSelect={handleSelectEmoji} />
                    </div>
                )}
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
                ) : isNotJoined && channel ? (
                    <div className="px-4 py-3 rounded-2xl bg-dash-panel-2/80 border border-dash-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-8 h-8 rounded-xl bg-primary-green/12 border border-primary-green/25 text-primary-green flex items-center justify-center shrink-0 font-bold text-sm">
                                #
                            </span>
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-dash-text truncate">
                                    Join #{channel.name} to send messages and react
                                </p>
                                <p className="text-[11px] text-dash-text-muted truncate">
                                    {channel.memberCount ?? 0}{" "}
                                    {(channel.memberCount ?? 0) === 1
                                        ? "member"
                                        : "members"}{" "}
                                    in this channel
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            disabled={isJoining || !onJoinChannel}
                            onClick={onJoinChannel}
                            className="px-4 py-2 rounded-xl bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                        >
                            {isJoining ? "Joining..." : "Join Channel"}
                        </button>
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
                    <div className="rounded-[24px] bg-dash-panel-2/75 border border-dash-border focus-within:border-primary-green/60 shadow-md transition-colors overflow-hidden">
                        {/* WhatsApp-style Reply Preview */}
                        {replyingTo && (
                            <div className="px-3 pt-2.5">
                                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-dash-panel/90 border-l-4 border-primary-green">
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-semibold text-primary-green truncate">
                                            {formatUserDisplayName(replyingTo.sender)}
                                        </p>
                                        <p className="text-xs text-dash-text-muted truncate mt-0.5">
                                            {replyingTo.body || "Attachment"}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={onCancelReply}
                                        aria-label="Cancel reply"
                                        className="p-1 rounded-full text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer shrink-0"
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
                            </div>
                        )}

                        {/* Attachment Previews */}
                        {attachments.length > 0 && (
                            <div className="px-3.5 pt-2.5 flex flex-wrap gap-2">
                                {attachments.map((item) => (
                                    <div
                                        key={item.id}
                                        className="relative group/att w-16 h-16 rounded-xl overflow-hidden border border-dash-border hover:border-primary-green/60 bg-dash-panel transition-colors"
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onPreviewImage?.(item.previewUrl)
                                            }
                                            title={`Preview ${item.file.name}`}
                                            aria-label={`Preview ${item.file.name}`}
                                            className="w-full h-full block cursor-pointer focus:outline-none"
                                        >
                                            <img
                                                src={item.previewUrl}
                                                alt={item.file.name}
                                                className="w-full h-full object-cover group-hover/att:scale-105 transition-transform"
                                            />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => removeAttachment(item.id)}
                                            disabled={isSending}
                                            aria-label={`Remove ${item.file.name}`}
                                            className="absolute top-0.5 right-0.5 z-10 w-4 h-4 rounded-full bg-black/80 text-white flex items-center justify-center hover:bg-rose-600 cursor-pointer"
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

                        {/* Single-row WhatsApp-style Input Bar */}
                        <div className="flex items-end gap-1.5 px-2 py-1.5">
                            <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={
                                        isSending ||
                                        attachments.length >= COMMUNITY_MAX_ATTACHMENTS
                                    }
                                    title={`Attach up to ${COMMUNITY_MAX_ATTACHMENTS} images`}
                                    aria-label="Attach image"
                                    className="w-9 h-9 rounded-full flex items-center justify-center text-dash-text-muted hover:text-dash-text hover:bg-white/10 transition-colors disabled:opacity-40 cursor-pointer shrink-0"
                                >
                                    <svg
                                        className="w-6 h-6"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                        strokeWidth="2"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M15.75 7.5v8.25a3.75 3.75 0 1 1-7.5 0V6.75a2.25 2.25 0 1 1 4.5 0v8.25a.75.75 0 1 1-1.5 0V7.5"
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

                                <button
                                    type="button"
                                    onClick={() =>
                                        setIsEmojiPickerOpen((prev) => !prev)
                                    }
                                    disabled={isSending || isComposerBlocked}
                                    title="Insert emoji"
                                    aria-label="Insert emoji"
                                    aria-expanded={isEmojiPickerOpen}
                                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer shrink-0 ${
                                        isEmojiPickerOpen
                                            ? "bg-primary-green/15 text-primary-green"
                                            : "text-dash-text-muted hover:text-dash-text hover:bg-white/10"
                                    }`}
                                >
                                    <svg
                                        className="w-6 h-6"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                        strokeWidth="2"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M15.182 15.182a4.5 4.5 0 0 1-6.364 0M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75Zm-.375 0h.008v.008H9.375V9.75Zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75Zm-.375 0h.008v.008h-.008V9.75Z"
                                        />
                                    </svg>
                                </button>
                            </div>

                            <textarea
                                ref={textareaRef}
                                value={body}
                                onChange={handleBodyChange}
                                onKeyDown={handleKeyDown}
                                disabled={isSending}
                                maxLength={COMMUNITY_MAX_MESSAGE_LENGTH}
                                rows={1}
                                placeholder={`Message #${channel?.name ?? "community"}`}
                                className="flex-1 min-w-0 bg-transparent py-2 text-[14.5px] leading-[20px] text-dash-text placeholder:text-dash-text-muted/70 focus:outline-none resize-none max-h-32 overflow-y-auto"
                            />

                            {body.length > COMMUNITY_MAX_MESSAGE_LENGTH - 250 && (
                                <span className="text-[11px] tabular-nums text-amber-400 self-center pr-1 shrink-0">
                                    {body.length}/{COMMUNITY_MAX_MESSAGE_LENGTH}
                                </span>
                            )}

                            <button
                                type="button"
                                onClick={() => void handleSubmit()}
                                disabled={
                                    isSending ||
                                    (!body.trim() && attachments.length === 0)
                                }
                                aria-label="Send message"
                                className="w-9 h-9 rounded-full bg-primary-green hover:bg-primary-green-hover text-white flex items-center justify-center shrink-0 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-xs"
                            >
                                {isSending ? (
                                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <svg
                                        className="w-4 h-4 translate-x-[1px]"
                                        fill="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path d="M3.478 2.404a.75.75 0 0 0-.926.941l2.432 7.905H13.5a.75.75 0 0 1 0 1.5H4.984l-2.432 7.905a.75.75 0 0 0 .926.94 60.519 60.519 0 0 0 18.445-8.986.75.75 0 0 0 0-1.218A60.517 60.517 0 0 0 3.478 2.404Z" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>
                )}

                {attachmentError && (
                    <p className="text-[11px] text-rose-400 px-3">
                        {attachmentError}
                    </p>
                )}
            </div>
        </div>
    );
};
