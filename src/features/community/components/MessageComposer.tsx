import {
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type FC,
    type KeyboardEvent,
} from "react";
import { UserAvatar } from "@/components/ui";
import { useDebouncedValue } from "@/hooks";
import { formatDateTimeINR } from "@/utils";
import {
    COMMUNITY_MAX_ATTACHMENTS,
    COMMUNITY_MAX_IMAGE_SIZE_BYTES,
    COMMUNITY_MAX_MESSAGE_LENGTH,
    COMMUNITY_VALID_IMAGE_TYPES,
} from "../constants/communityMeta";
import type { SendCommunityMessageInput } from "../hooks/useCommunityChat";
import { communityService } from "../services/communityService";
import type {
    CommunityChannelDTO,
    CommunityMemberDTO,
    CommunityMessageDTO,
    CommunityMessageType,
    CommunityModerationStateDTO,
} from "../types";
import {
    extractMentionedSymbols,
    formatUserDisplayName,
} from "../utils/messageFormatting";

interface PendingImage {
    id: string;
    file: File;
    previewUrl: string;
}

interface TrackedMention {
    id: string;
    token: string;
}

interface ActiveMentionQuery {
    query: string;
    startIndex: number;
    endIndex: number;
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

function detectMentionQuery(
    value: string,
    caretPosition: number
): ActiveMentionQuery | null {
    const beforeCaret = value.slice(0, caretPosition);
    const match = /(?:^|\s)@([A-Za-z0-9._-]{0,24})$/.exec(beforeCaret);
    if (!match) return null;
    const atIndex = beforeCaret.lastIndexOf("@");
    if (atIndex === -1) return null;
    return {
        query: match[1] ?? "",
        startIndex: atIndex,
        endIndex: caretPosition,
    };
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
    const [messageType, setMessageType] = useState<CommunityMessageType>("TEXT");
    const [attachments, setAttachments] = useState<PendingImage[]>([]);
    const [attachmentError, setAttachmentError] = useState<string | null>(null);
    const [isSending, setIsSending] = useState(false);

    const [mentionQuery, setMentionQuery] = useState<ActiveMentionQuery | null>(null);
    const [mentionResults, setMentionResults] = useState<CommunityMemberDTO[]>([]);
    const [isSearchingMembers, setIsSearchingMembers] = useState(false);
    const [selectedMentionIndex, setSelectedMentionIndex] = useState(0);
    const trackedMentionsRef = useRef<TrackedMention[]>([]);

    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const latestAttachmentsRef = useRef(attachments);

    useEffect(() => {
        latestAttachmentsRef.current = attachments;
    }, [attachments]);

    const debouncedMentionSearch = useDebouncedValue(mentionQuery?.query ?? "", 200, {
        flushEmptyString: true,
    });
    const isMentionActive = mentionQuery !== null;

    useEffect(() => {
        return () => {
            latestAttachmentsRef.current.forEach((item) => {
                if (item.previewUrl.startsWith("blob:")) {
                    URL.revokeObjectURL(item.previewUrl);
                }
            });
        };
    }, []);

    useEffect(() => {
        if (!isMentionActive) {
            return;
        }

        let cancelled = false;

        void communityService
            .searchMembers(debouncedMentionSearch, 10)
            .then((members) => {
                if (!cancelled) {
                    setMentionResults(members);
                    setSelectedMentionIndex(0);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setMentionResults([]);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setIsSearchingMembers(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [debouncedMentionSearch, isMentionActive]);

    const isBanned = Boolean(moderation?.isBanned);
    const isMuted = Boolean(moderation?.isMuted);
    const isReadOnlyChannel = Boolean(channel?.isReadOnly && !isAdmin);
    const isComposerBlocked = !channel || isBanned || isMuted || isReadOnlyChannel;

    const handleBodyChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
        const nextVal = e.target.value;
        setBody(nextVal);
        onTyping();

        const caret = e.target.selectionStart ?? nextVal.length;
        const nextMentionQuery = detectMentionQuery(nextVal, caret);
        setMentionQuery(nextMentionQuery);
        if (nextMentionQuery) {
            setIsSearchingMembers(true);
        } else {
            setIsSearchingMembers(false);
            setMentionResults([]);
        }
    };

    const insertMention = (member: CommunityMemberDTO) => {
        if (!mentionQuery) return;
        const displayName = formatUserDisplayName(member);
        const token = `@${displayName}`;
        const before = body.slice(0, mentionQuery.startIndex);
        const after = body.slice(mentionQuery.endIndex);
        const nextBody = `${before}${token} ${after}`;

        if (nextBody.length > COMMUNITY_MAX_MESSAGE_LENGTH) return;

        trackedMentionsRef.current.push({ id: member.id, token });
        setBody(nextBody);
        setMentionQuery(null);
        setMentionResults([]);

        requestAnimationFrame(() => {
            if (textareaRef.current) {
                const cursorPos = before.length + token.length + 1;
                textareaRef.current.focus();
                textareaRef.current.setSelectionRange(cursorPos, cursorPos);
            }
        });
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

        const mentionedUserIds = Array.from(
            new Set(
                trackedMentionsRef.current
                    .filter((m) => trimmed.includes(m.token))
                    .map((m) => m.id)
            )
        );
        const mentionedSymbols = extractMentionedSymbols(trimmed);

        const ok = await onSendMessage({
            type: messageType,
            body: trimmed,
            parentMessageId: replyingTo?.id ?? null,
            files: attachments.map((a) => a.file),
            mentionedSymbols,
            mentionedUserIds,
        });

        setIsSending(false);

        if (ok) {
            setBody("");
            setMentionQuery(null);
            trackedMentionsRef.current = [];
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
        if (mentionQuery && mentionResults.length > 0) {
            if (e.key === "ArrowDown") {
                e.preventDefault();
                setSelectedMentionIndex((prev) => (prev + 1) % mentionResults.length);
                return;
            }
            if (e.key === "ArrowUp") {
                e.preventDefault();
                setSelectedMentionIndex(
                    (prev) => (prev - 1 + mentionResults.length) % mentionResults.length
                );
                return;
            }
            if (e.key === "Enter" || e.key === "Tab") {
                e.preventDefault();
                const picked = mentionResults[selectedMentionIndex];
                if (picked) insertMention(picked);
                return;
            }
            if (e.key === "Escape") {
                e.preventDefault();
                setMentionQuery(null);
                return;
            }
        }

        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void handleSubmit();
        }
    };

    return (
        <div className="px-4 py-3 bg-dash-panel border-t border-dash-border shrink-0 space-y-2 relative">
            {/* Rate limit warning */}
            {rateLimitMessage && (
                <div className="px-3 py-2 rounded-lg bg-amber-500/12 border border-amber-500/30 text-xs text-amber-400 flex items-center gap-2">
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

            {/* Moderation / Read-Only Banner */}
            {isBanned ? (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400 flex items-start gap-2.5">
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
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-400 flex items-start gap-2.5">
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
                <div className="p-3 rounded-xl bg-dash-panel-2 border border-dash-border text-xs text-dash-text-muted flex items-center gap-2">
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
                        This announcement channel is read-only. Only admins can post here.
                    </span>
                </div>
            ) : (
                <>
                    {/* Mention Autocomplete Popover */}
                    {mentionQuery && (mentionResults.length > 0 || isSearchingMembers) && (
                        <div className="absolute left-4 right-4 sm:right-auto sm:w-80 bottom-full mb-2 bg-dash-panel border border-dash-border rounded-xl shadow-2xl overflow-hidden z-30">
                            <div className="px-3 py-1.5 border-b border-dash-border text-[10px] font-semibold uppercase tracking-wider text-dash-text-muted flex items-center justify-between">
                                <span>Mention Trader</span>
                                {isSearchingMembers && <span>Searching...</span>}
                            </div>
                            <div className="max-h-48 overflow-y-auto custom-scrollbar divide-y divide-dash-border/40">
                                {mentionResults.map((member, index) => (
                                    <button
                                        key={member.id}
                                        type="button"
                                        onClick={() => insertMention(member)}
                                        className={`w-full px-3 py-2 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                                            index === selectedMentionIndex
                                                ? "bg-primary-green/15 text-dash-text"
                                                : "hover:bg-dash-panel-2 text-dash-text"
                                        }`}
                                    >
                                        <UserAvatar
                                            src={member.profileImage}
                                            firstName={member.firstName}
                                            lastName={member.lastName}
                                            size="sm"
                                        />
                                        <span className="text-xs font-medium truncate flex-1">
                                            {formatUserDisplayName(member)}
                                        </span>
                                        {member.role === "ADMIN" && (
                                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-primary-green/15 text-primary-green">
                                                ADMIN
                                            </span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Reply preview */}
                    {replyingTo && (
                        <div className="px-3 py-1.5 rounded-lg bg-dash-panel-2 border border-dash-border flex items-center justify-between gap-2 text-xs">
                            <div className="min-w-0 flex items-center gap-1.5">
                                <span className="text-primary-green font-semibold shrink-0">
                                    Replying to {formatUserDisplayName(replyingTo.sender)}:
                                </span>
                                <span className="text-dash-text-muted truncate">
                                    {replyingTo.body || "Attachment"}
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

                    {/* Image Attachment Previews */}
                    {attachments.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {attachments.map((item) => (
                                <div
                                    key={item.id}
                                    className="relative w-14 h-14 rounded-lg overflow-hidden border border-dash-border bg-dash-panel-2"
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

                    {attachmentError && (
                        <p className="text-[11px] text-rose-400">{attachmentError}</p>
                    )}

                    {/* Input Shell */}
                    <div className="rounded-xl bg-dash-panel-2 border border-dash-border focus-within:border-primary-green/60 transition-colors p-2.5 space-y-2">
                        <textarea
                            ref={textareaRef}
                            value={body}
                            onChange={handleBodyChange}
                            onKeyDown={handleKeyDown}
                            disabled={isSending}
                            maxLength={COMMUNITY_MAX_MESSAGE_LENGTH}
                            rows={2}
                            placeholder={`Message #${channel?.name ?? "community"} · Tag stocks with $RELIANCE or mention with @`}
                            className="w-full bg-transparent text-[13px] text-dash-text placeholder:text-dash-text-muted/80 focus:outline-none resize-none max-h-36"
                        />

                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-dash-border/60">
                            <div className="flex items-center gap-2">
                                <div className="inline-flex rounded-lg bg-dash-panel border border-dash-border p-0.5">
                                    <button
                                        type="button"
                                        onClick={() => setMessageType("TEXT")}
                                        className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                                            messageType === "TEXT"
                                                ? "bg-dash-nav-active text-dash-text"
                                                : "text-dash-text-muted hover:text-dash-text"
                                        }`}
                                    >
                                        Text
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setMessageType("TRADE_IDEA")}
                                        className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                                            messageType === "TRADE_IDEA"
                                                ? "bg-indigo-500/20 text-indigo-400"
                                                : "text-dash-text-muted hover:text-dash-text"
                                        }`}
                                    >
                                        Trade Idea
                                    </button>
                                </div>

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
                                            : "text-dash-text-muted"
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
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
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
                </>
            )}
        </div>
    );
};
