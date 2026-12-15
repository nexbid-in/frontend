import { useState, type FC, type KeyboardEvent } from "react";
import { UserAvatar } from "@/components/ui";
import {
    COMMUNITY_MAX_MESSAGE_LENGTH,
    COMMUNITY_REACTION_EMOJIS,
} from "../constants/communityMeta";
import type { CommunityMessageDTO } from "../types";
import {
    extractMentionedSymbols,
    formatCommunityTime,
    formatUserDisplayName,
} from "../utils/messageFormatting";
import { MessageBodyRenderer } from "./MessageBodyRenderer";
import type { EditCommunityMessageInput } from "../hooks/useCommunityChat";

const QUICK_EMOJIS = ["👍", "🚀", "🔥"] as const;

interface MessageItemProps {
    message: CommunityMessageDTO;
    currentUserId?: string;
    isCurrentUserAdmin: boolean;
    isGrouped?: boolean;
    isHighlighted?: boolean;
    onReply: (message: CommunityMessageDTO) => void;
    onEdit: (messageId: string, input: EditCommunityMessageInput) => Promise<boolean>;
    onDelete: (message: CommunityMessageDTO) => void;
    onToggleReaction: (messageId: string, emoji: string) => void;
    onTogglePin?: (message: CommunityMessageDTO) => void;
    onReport: (message: CommunityMessageDTO) => void;
    onSymbolClick: (symbol: string) => void;
    onImageClick: (url: string) => void;
    onJumpToMessage?: (messageId: string) => void;
}

export const MessageItem: FC<MessageItemProps> = ({
    message,
    currentUserId,
    isCurrentUserAdmin,
    isGrouped = false,
    isHighlighted = false,
    onReply,
    onEdit,
    onDelete,
    onToggleReaction,
    onTogglePin,
    onReport,
    onSymbolClick,
    onImageClick,
    onJumpToMessage,
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editBody, setEditBody] = useState(message.body);
    const [isSavingEdit, setIsSavingEdit] = useState(false);
    const [showReactionPicker, setShowReactionPicker] = useState(false);

    const senderId = message.sender?.id ?? message.senderId;
    const isOwnMessage = Boolean(currentUserId && senderId === currentUserId);
    const canEdit = isOwnMessage && !message.isDeleted;
    const canDelete = (isOwnMessage || isCurrentUserAdmin) && !message.isDeleted;
    const canReport = !isOwnMessage && !message.isDeleted;
    const isSenderAdmin = message.sender?.role === "ADMIN";
    const isTradeIdea = message.type === "TRADE_IDEA" && !message.isDeleted;
    const senderName = formatUserDisplayName(message.sender);
    const timeStr = formatCommunityTime(message.createdAt);

    const handleStartEdit = () => {
        setEditBody(message.body);
        setIsEditing(true);
    };

    const handleSaveEdit = async () => {
        const trimmed = editBody.trim();
        if (!trimmed || trimmed.length > COMMUNITY_MAX_MESSAGE_LENGTH || isSavingEdit) {
            return;
        }
        setIsSavingEdit(true);
        const mentionedSymbols = extractMentionedSymbols(trimmed);
        const ok = await onEdit(message.id, {
            body: trimmed,
            mentionedSymbols,
            mentionedUserIds: message.mentionedUserIds ?? [],
        });
        setIsSavingEdit(false);
        if (ok) {
            setIsEditing(false);
        }
    };

    const handleEditKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void handleSaveEdit();
        } else if (e.key === "Escape") {
            e.preventDefault();
            setIsEditing(false);
        }
    };

    return (
        <article
            id={`community-msg-${message.id}`}
            className={`group relative px-3 sm:px-4 rounded-xl transition-colors ${
                isGrouped ? "py-1" : "pt-3 pb-1.5 mt-1"
            } ${
                isHighlighted
                    ? "bg-primary-green/12 ring-1 ring-primary-green/40"
                    : "hover:bg-dash-panel/70"
            }`}
        >
            {/* Floating Action Pill */}
            {!message.isDeleted && !isEditing && (
                <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-0.5 bg-dash-panel border border-dash-border rounded-xl px-1 py-0.5 shadow-lg absolute -top-3 right-3 z-20">
                    {QUICK_EMOJIS.map((emoji) => (
                        <button
                            key={emoji}
                            type="button"
                            onClick={() => onToggleReaction(message.id, emoji)}
                            title={`React ${emoji}`}
                            className="w-6 h-6 rounded-lg hover:bg-dash-panel-2 flex items-center justify-center text-xs transition-transform hover:scale-110 cursor-pointer"
                        >
                            {emoji}
                        </button>
                    ))}

                    <div className="w-px h-3.5 bg-dash-border mx-0.5" />

                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setShowReactionPicker((prev) => !prev)}
                            title="More reactions"
                            aria-label="More reactions"
                            className="p-1 rounded-lg text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
                        >
                            <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="2"
                            >
                                <circle cx="12" cy="12" r="10" />
                                <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                                <line x1="9" y1="9" x2="9.01" y2="9" />
                                <line x1="15" y1="9" x2="15.01" y2="9" />
                            </svg>
                        </button>

                        {showReactionPicker && (
                            <div
                                onMouseLeave={() => setShowReactionPicker(false)}
                                className="absolute right-0 bottom-full mb-1.5 flex items-center gap-1 px-1.5 py-1 rounded-xl bg-dash-panel border border-dash-border shadow-xl z-30"
                            >
                                {COMMUNITY_REACTION_EMOJIS.map((emoji) => (
                                    <button
                                        key={emoji}
                                        type="button"
                                        onClick={() => {
                                            setShowReactionPicker(false);
                                            onToggleReaction(message.id, emoji);
                                        }}
                                        className="w-7 h-7 rounded-lg hover:bg-dash-panel-2 flex items-center justify-center text-sm transition-transform hover:scale-110 cursor-pointer"
                                    >
                                        {emoji}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => onReply(message)}
                        title="Reply"
                        aria-label="Reply"
                        className="p-1 rounded-lg text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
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
                                d="M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3"
                            />
                        </svg>
                    </button>

                    {canEdit && (
                        <button
                            type="button"
                            onClick={handleStartEdit}
                            title="Edit message"
                            aria-label="Edit message"
                            className="p-1 rounded-lg text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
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
                                    d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Z"
                                />
                            </svg>
                        </button>
                    )}

                    {isCurrentUserAdmin && onTogglePin && (
                        <button
                            type="button"
                            onClick={() => onTogglePin(message)}
                            title={message.isPinned ? "Unpin message" : "Pin message"}
                            aria-label={message.isPinned ? "Unpin message" : "Pin message"}
                            className={`p-1 rounded-lg transition-colors cursor-pointer ${
                                message.isPinned
                                    ? "text-amber-400 bg-amber-500/10"
                                    : "text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2"
                            }`}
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
                                    d="M16.5 3.75V16.5L12 14.25 7.5 16.5V3.75m9 0H18A2.25 2.25 0 0 1 20.25 6v12A2.25 2.25 0 0 1 18 20.25H6A2.25 2.25 0 0 1 3.75 18V6A2.25 2.25 0 0 1 6 3.75h1.5m9 0h-9"
                                />
                            </svg>
                        </button>
                    )}

                    {canDelete && (
                        <button
                            type="button"
                            onClick={() => onDelete(message)}
                            title="Delete message"
                            aria-label="Delete message"
                            className="p-1 rounded-lg text-dash-text-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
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
                                    d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                                />
                            </svg>
                        </button>
                    )}

                    {canReport && (
                        <button
                            type="button"
                            onClick={() => onReport(message)}
                            title="Report message"
                            aria-label="Report message"
                            className="p-1 rounded-lg text-dash-text-muted hover:text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer"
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
                                    d="M3 3v1.5M3 21v-6m0 0 2.77-.693a9 9 0 0 1 6.208.682l.108.054a9 9 0 0 0 6.086.71l3.114-.732a48.524 48.524 0 0 1-.005-10.499l-3.11.732a9 9 0 0 1-6.085-.711l-.108-.054a9 9 0 0 0-6.208-.682L3 4.5M3 15V4.5"
                                />
                            </svg>
                        </button>
                    )}
                </div>
            )}

            <div className="flex items-start gap-3">
                {isGrouped ? (
                    <div className="w-8 shrink-0 flex items-center justify-end pt-0.5">
                        <span className="opacity-0 group-hover:opacity-100 text-[10px] text-dash-text-muted/75 tabular-nums select-none transition-opacity">
                            {timeStr.replace(/\s?(am|pm)$/i, "")}
                        </span>
                    </div>
                ) : (
                    <UserAvatar
                        src={message.sender?.profileImage}
                        firstName={message.sender?.firstName}
                        lastName={message.sender?.lastName}
                        size="sm"
                        className="mt-0.5 ring-1 ring-dash-border/70"
                        fallbackClassName={
                            isSenderAdmin
                                ? "bg-primary-green/20 text-primary-green"
                                : "bg-dash-panel-3 text-dash-text"
                        }
                    />
                )}

                <div className="flex-1 min-w-0">
                    {/* Reply-to quote card */}
                    {message.parentMessage && (
                        <button
                            type="button"
                            onClick={() =>
                                message.parentMessage?.id &&
                                onJumpToMessage?.(message.parentMessage.id)
                            }
                            className="mb-1.5 px-2.5 py-1 rounded-r-lg bg-dash-panel-2/80 hover:bg-dash-panel-2 border-l-2 border-primary-green text-left inline-flex items-center gap-1.5 text-[11px] text-dash-text-muted hover:text-dash-text max-w-full transition-colors cursor-pointer"
                        >
                            <svg
                                className="w-3 h-3 text-primary-green shrink-0"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="2"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3"
                                />
                            </svg>
                            <span className="font-semibold text-dash-text/90 shrink-0">
                                {message.parentMessage.senderName ||
                                    formatUserDisplayName(message.parentMessage.sender)}
                            </span>
                            <span className="truncate opacity-85">
                                {message.parentMessage.isDeleted
                                    ? "[This message was deleted]"
                                    : message.parentMessage.body || "Attachment"}
                            </span>
                        </button>
                    )}

                    {/* Sender Header (shown on ungrouped messages) */}
                    {!isGrouped && (
                        <div className="flex items-center gap-2 flex-wrap mb-0.5">
                            <span
                                className={`text-[13px] font-semibold ${
                                    isOwnMessage ? "text-primary-green" : "text-dash-text"
                                }`}
                            >
                                {senderName}
                            </span>

                            {isSenderAdmin && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider bg-primary-green/15 text-primary-green border border-primary-green/30">
                                    ADMIN
                                </span>
                            )}

                            {message.isPinned && !message.isDeleted && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-semibold bg-amber-500/12 text-amber-400 border border-amber-500/25">
                                    Pinned
                                </span>
                            )}

                            <span className="text-[11px] text-dash-text-muted/80 tabular-nums">
                                {timeStr}
                            </span>

                            {message.editedAt && !message.isDeleted && (
                                <span className="text-[10px] text-dash-text-muted/70 italic">
                                    (edited)
                                </span>
                            )}
                        </div>
                    )}

                    {/* Message Content / Trade Idea Card / Edit / Deleted */}
                    {message.isDeleted ? (
                        <p className="text-xs italic text-dash-text-muted/70 py-0.5">
                            {message.body || "[This message was deleted]"}
                        </p>
                    ) : isEditing ? (
                        <div className="space-y-2 mt-1">
                            <textarea
                                value={editBody}
                                onChange={(e) => setEditBody(e.target.value)}
                                onKeyDown={handleEditKeyDown}
                                maxLength={COMMUNITY_MAX_MESSAGE_LENGTH}
                                rows={3}
                                autoFocus
                                className="w-full rounded-xl bg-dash-panel border border-dash-border px-3 py-2 text-[13px] text-dash-text focus:outline-none focus:border-primary-green resize-none"
                            />
                            <div className="flex items-center justify-between text-[11px] text-dash-text-muted">
                                <span>
                                    Enter to save · Esc to cancel ({editBody.length}/
                                    {COMMUNITY_MAX_MESSAGE_LENGTH})
                                </span>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsEditing(false)}
                                        disabled={isSavingEdit}
                                        className="px-2.5 py-1 rounded-md hover:bg-dash-panel-2 text-dash-text-muted hover:text-dash-text cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => void handleSaveEdit()}
                                        disabled={!editBody.trim() || isSavingEdit}
                                        className="px-3 py-1 rounded-md bg-primary-green hover:bg-primary-green-hover text-white font-medium disabled:opacity-50 cursor-pointer"
                                    >
                                        {isSavingEdit ? "Saving..." : "Save"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : isTradeIdea ? (
                        <div className="mt-1 rounded-2xl bg-dash-panel border border-indigo-500/30 p-3.5 shadow-sm relative overflow-hidden">
                            <div className="absolute inset-y-0 left-0 w-1 bg-indigo-500" />
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                                    <svg
                                        className="w-3 h-3"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                        strokeWidth="2"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941"
                                        />
                                    </svg>
                                    Trade Idea
                                </span>

                                {message.editedAt && (
                                    <span className="text-[10px] text-dash-text-muted italic">
                                        (edited)
                                    </span>
                                )}
                            </div>

                            <MessageBodyRenderer
                                body={message.body}
                                mentionedSymbols={message.mentionedSymbols}
                                onSymbolClick={onSymbolClick}
                            />
                        </div>
                    ) : (
                        <div className="flex items-baseline gap-2">
                            <div className="flex-1 min-w-0">
                                <MessageBodyRenderer
                                    body={message.body}
                                    mentionedSymbols={message.mentionedSymbols}
                                    onSymbolClick={onSymbolClick}
                                />
                            </div>
                            {isGrouped && message.editedAt && (
                                <span className="text-[10px] text-dash-text-muted/70 italic shrink-0">
                                    (edited)
                                </span>
                            )}
                        </div>
                    )}

                    {/* Image Attachments */}
                    {!message.isDeleted &&
                        Array.isArray(message.attachmentUrls) &&
                        message.attachmentUrls.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                                {message.attachmentUrls.slice(0, 3).map((url, idx) => (
                                    <button
                                        key={`${url}-${idx}`}
                                        type="button"
                                        onClick={() => onImageClick(url)}
                                        className="relative group/img rounded-xl overflow-hidden border border-dash-border bg-dash-panel-2 hover:border-primary-green/60 transition-colors cursor-pointer max-w-[240px] max-h-[170px]"
                                    >
                                        <img
                                            src={url}
                                            alt={`Attachment ${idx + 1}`}
                                            loading="lazy"
                                            className="w-full h-full max-h-[170px] object-cover group-hover/img:scale-[1.02] transition-transform"
                                        />
                                    </button>
                                ))}
                            </div>
                        )}

                    {/* Reactions */}
                    {!message.isDeleted &&
                        Array.isArray(message.reactions) &&
                        message.reactions.length > 0 && (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                {message.reactions
                                    .filter((r) => r.count > 0)
                                    .map((reaction) => (
                                        <button
                                            key={reaction.emoji}
                                            type="button"
                                            onClick={() =>
                                                onToggleReaction(message.id, reaction.emoji)
                                            }
                                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors cursor-pointer ${
                                                reaction.reactedByMe
                                                    ? "bg-primary-green/15 border-primary-green/45 text-dash-text"
                                                    : "bg-dash-panel-2 border-dash-border text-dash-text-muted hover:text-dash-text hover:border-dash-text-muted/40"
                                            }`}
                                        >
                                            <span>{reaction.emoji}</span>
                                            <span className="text-[11px] font-medium tabular-nums">
                                                {reaction.count}
                                            </span>
                                        </button>
                                    ))}
                            </div>
                        )}
                </div>
            </div>
        </article>
    );
};
