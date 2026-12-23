import { useCallback, useRef, useState, type FC, type KeyboardEvent } from "react";
import { UserAvatar } from "@/components/ui";
import { useClickOutside, useEscapeKey } from "@/hooks";
import {
    COMMUNITY_MAX_MESSAGE_LENGTH,
    COMMUNITY_REACTION_EMOJIS,
} from "../constants/communityMeta";
import type { CommunityMessageDTO } from "../types";
import {
    formatCommunityTime,
    formatUserDisplayName,
    getEmojiOnlyCount,
    insertTextAtCursor,
    splitTextWithEmojis,
} from "../utils/messageFormatting";
import type { EditCommunityMessageInput } from "../hooks/useCommunityChat";
import { CommunityEmojiPicker } from "./CommunityEmojiPicker";

interface MessageItemProps {
    message: CommunityMessageDTO;
    currentUserId?: string;
    isCurrentUserAdmin: boolean;
    isChannelJoined?: boolean;
    canReply?: boolean;
    isGrouped?: boolean;
    isHighlighted?: boolean;
    onReply: (message: CommunityMessageDTO) => void;
    onEdit: (messageId: string, input: EditCommunityMessageInput) => Promise<boolean>;
    onDelete: (message: CommunityMessageDTO) => void;
    onToggleReaction: (messageId: string, emoji: string) => void;
    onTogglePin?: (message: CommunityMessageDTO) => void;
    onReport: (message: CommunityMessageDTO) => void;
    onImageClick: (url: string) => void;
    onJumpToMessage?: (messageId: string) => void;
}

export const MessageItem: FC<MessageItemProps> = ({
    message,
    currentUserId,
    isCurrentUserAdmin,
    isChannelJoined = true,
    canReply = true,
    isGrouped = false,
    isHighlighted = false,
    onReply,
    onEdit,
    onDelete,
    onToggleReaction,
    onTogglePin,
    onReport,
    onImageClick,
    onJumpToMessage,
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editBody, setEditBody] = useState(message.body);
    const [isSavingEdit, setIsSavingEdit] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isReactionPickerOpen, setIsReactionPickerOpen] = useState(false);
    const [isEditEmojiPickerOpen, setIsEditEmojiPickerOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const editTextareaRef = useRef<HTMLTextAreaElement>(null);
    const editEmojiPopoverRef = useRef<HTMLDivElement>(null);

    const closeMenu = useCallback(() => {
        setIsMenuOpen(false);
        setIsReactionPickerOpen(false);
    }, []);
    const closeEditEmojiPicker = useCallback(() => {
        setIsEditEmojiPickerOpen(false);
    }, []);
    useClickOutside(menuRef, isMenuOpen, closeMenu);
    useEscapeKey(isMenuOpen, closeMenu);
    useClickOutside(editEmojiPopoverRef, isEditEmojiPickerOpen, closeEditEmojiPicker);
    useEscapeKey(isEditEmojiPickerOpen, closeEditEmojiPicker);

    if (message.type === "SYSTEM" && !message.isDeleted) {
        return (
            <div
                id={`community-msg-${message.id}`}
                className="py-2 px-3 flex justify-center"
            >
                <span className="px-3 py-1 rounded-full bg-dash-panel-2/80 border border-dash-border text-[11px] text-dash-text-muted">
                    {message.body}
                </span>
            </div>
        );
    }

    const senderId = message.sender?.id ?? message.senderId;
    const isOwnMessage = Boolean(currentUserId && senderId === currentUserId);
    const canCopy = !message.isDeleted && Boolean(message.body?.trim());
    const canEdit = isChannelJoined && isOwnMessage && !message.isDeleted;
    const canDelete =
        (isChannelJoined && isOwnMessage && !message.isDeleted) ||
        (isCurrentUserAdmin && !message.isDeleted);
    const isSenderAdmin = message.sender?.role === "ADMIN";
    const canReport =
        isChannelJoined && !isOwnMessage && !message.isDeleted && !isSenderAdmin;
    const senderName = formatUserDisplayName(message.sender);
    const timeStr = formatCommunityTime(message.createdAt);

    const handleCopyMessage = async () => {
        if (!canCopy) return;
        setIsMenuOpen(false);
        try {
            await navigator.clipboard.writeText(message.body);
        } catch {
            // Clipboard write failed silently
        }
    };

    const handleStartEdit = () => {
        closeMenu();
        setEditBody(message.body);
        setIsEditEmojiPickerOpen(false);
        setIsEditing(true);
    };

    const handleInsertEditEmoji = (emoji: string) => {
        const el = editTextareaRef.current;
        const { nextValue, nextCursor } = insertTextAtCursor(
            editBody,
            emoji,
            el?.selectionStart,
            el?.selectionEnd,
            COMMUNITY_MAX_MESSAGE_LENGTH
        );
        if (nextValue !== editBody) {
            setEditBody(nextValue);
        }
        requestAnimationFrame(() => {
            const target = editTextareaRef.current;
            if (!target) return;
            target.focus();
            target.setSelectionRange(nextCursor, nextCursor);
        });
    };

    const handleSaveEdit = async () => {
        const trimmed = editBody.trim();
        if (!trimmed || trimmed.length > COMMUNITY_MAX_MESSAGE_LENGTH || isSavingEdit) {
            return;
        }
        setIsSavingEdit(true);
        const ok = await onEdit(message.id, { body: trimmed });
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

    const bubbleRadiusClass = isOwnMessage
        ? isGrouped
            ? "rounded-2xl"
            : "rounded-2xl rounded-tr-sm"
        : isGrouped
        ? "rounded-2xl"
        : "rounded-2xl rounded-tl-sm";

    const bubbleSurfaceClass = message.isDeleted
        ? "bg-dash-panel-2/40 border border-dash-border/60 text-dash-text-muted"
        : isOwnMessage
        ? "bg-primary-green/12 border border-primary-green/25 text-dash-text"
        : "bg-dash-panel-2/85 border border-dash-border text-dash-text";

    const visibleReactions =
        !message.isDeleted && Array.isArray(message.reactions)
            ? message.reactions.filter((r) => r.count > 0)
            : [];

    const hasAttachments =
        Array.isArray(message.attachmentUrls) && message.attachmentUrls.length > 0;
    const emojiOnlyCount =
        !message.isDeleted && !hasAttachments
            ? getEmojiOnlyCount(message.body)
            : 0;
    const isSingleEmojiFloating =
        emojiOnlyCount === 1 && !message.parentMessage && !hasAttachments && !isEditing;
    const messageBodyClass =
        emojiOnlyCount >= 2
            ? "text-[22px] leading-[28px] tracking-wide whitespace-pre-wrap break-words"
            : "text-[14.5px] leading-[21px] whitespace-pre-wrap break-words";

    return (
        <article
            id={`community-msg-${message.id}`}
            className={`group flex -mx-3 px-3 sm:-mx-6 sm:px-6 py-1 transition-colors duration-300 ${
                isOwnMessage ? "justify-end" : "justify-start"
            } ${isGrouped ? "mt-0.5" : "mt-2.5"} ${
                isHighlighted ? "bg-primary-green/15" : "bg-transparent"
            }`}
        >
            <div
                className={`flex items-start gap-2.5 max-w-[85%] sm:max-w-[72%] ${
                    isOwnMessage ? "flex-row-reverse" : "flex-row"
                }`}
            >
                {/* Incoming Avatar / Spacer */}
                {!isOwnMessage &&
                    (isGrouped ? (
                        <div className="w-8 shrink-0" />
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
                    ))}

                <div
                    className={`flex flex-col min-w-0 ${
                        isOwnMessage ? "items-end" : "items-start"
                    }`}
                >
                    {/* Sender Header (incoming ungrouped only) */}
                    {!isOwnMessage && !isGrouped && (
                        <div className="flex items-center gap-1.5 mb-1 px-1">
                            <span className="text-xs font-semibold text-dash-text">
                                {senderName}
                            </span>
                            {isSenderAdmin && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider bg-primary-green/15 text-primary-green border border-primary-green/30">
                                    ADMIN
                                </span>
                            )}
                        </div>
                    )}

                    {/* Bubble + WhatsApp-style Chevron Trigger & Menu */}
                    <div className="relative" ref={menuRef}>
                        <div
                            className={`relative ${
                                isSingleEmojiFloating
                                    ? "px-1 py-0.5 bg-transparent"
                                    : `px-3.5 py-2 ${bubbleRadiusClass} ${bubbleSurfaceClass} shadow-xs`
                            }`}
                        >
                            {/* Subtle top-right chevron button on hover / open */}
                            {!message.isDeleted && !isEditing && (
                                <button
                                    type="button"
                                    onClick={() => setIsMenuOpen((prev) => !prev)}
                                    aria-label="Message options"
                                    aria-expanded={isMenuOpen}
                                    aria-haspopup="menu"
                                    className={`absolute top-1.5 right-2 p-0.5 flex items-center justify-center transition-opacity cursor-pointer text-dash-text-muted hover:text-dash-text z-10 ${
                                        isMenuOpen
                                            ? "opacity-100"
                                            : "opacity-0 group-hover:opacity-100 focus:opacity-100"
                                    }`}
                                >
                                    <svg
                                        className="w-3.5 h-3.5"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                        strokeWidth="2.2"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="m19 9-7 7-7-7"
                                        />
                                    </svg>
                                </button>
                            )}

                            {/* Nested Reply Quote */}
                            {!message.isDeleted && message.parentMessage && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        message.parentMessage?.id &&
                                        onJumpToMessage?.(message.parentMessage.id)
                                    }
                                    className="mb-1.5 w-full px-2.5 py-1.5 rounded-lg bg-dash-bg/50 hover:bg-dash-bg/80 border-l-2 border-primary-green text-left transition-colors cursor-pointer"
                                >
                                    <p className="text-[11px] font-semibold text-primary-green truncate">
                                        {message.parentMessage.senderName ||
                                            formatUserDisplayName(
                                                message.parentMessage.sender
                                            )}
                                    </p>
                                    <p className="text-[11px] text-dash-text-muted truncate mt-0.5">
                                        {message.parentMessage.isDeleted
                                            ? "[This message was deleted]"
                                            : message.parentMessage.body || "Attachment"}
                                    </p>
                                </button>
                            )}

                            {message.isDeleted ? (
                                <div className="flex items-end justify-between gap-3">
                                    <p className="inline-flex items-center gap-1.5 text-[12.5px] italic text-dash-text-muted">
                                        <svg
                                            className="w-3.5 h-3.5 shrink-0 opacity-80"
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
                                        <span>This message was deleted</span>
                                    </p>
                                    <span className="text-[10px] text-dash-text-muted/80 tabular-nums shrink-0 leading-none pb-0.5 select-none">
                                        {timeStr}
                                    </span>
                                </div>
                            ) : isEditing ? (
                                <div
                                    ref={editEmojiPopoverRef}
                                    className="relative space-y-2 min-w-[260px] sm:min-w-[340px]"
                                >
                                    {isEditEmojiPickerOpen && (
                                        <div className="absolute bottom-full right-0 mb-2 z-40">
                                            <CommunityEmojiPicker
                                                onSelect={handleInsertEditEmoji}
                                                width={300}
                                                height={340}
                                            />
                                        </div>
                                    )}
                                    <textarea
                                        ref={editTextareaRef}
                                        value={editBody}
                                        onChange={(e) => setEditBody(e.target.value)}
                                        onKeyDown={handleEditKeyDown}
                                        maxLength={COMMUNITY_MAX_MESSAGE_LENGTH}
                                        rows={3}
                                        autoFocus
                                        className="w-full rounded-xl bg-dash-panel border border-dash-border px-3 py-2 text-[13px] text-dash-text focus:outline-none focus:border-primary-green resize-none"
                                    />
                                    <div className="flex items-center justify-between text-[11px] text-dash-text-muted">
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setIsEditEmojiPickerOpen(
                                                        (prev) => !prev
                                                    )
                                                }
                                                title="Insert emoji"
                                                aria-label="Insert emoji"
                                                className={`p-1 rounded-md transition-colors cursor-pointer ${
                                                    isEditEmojiPickerOpen
                                                        ? "bg-primary-green/15 text-primary-green"
                                                        : "hover:bg-dash-panel-2 text-dash-text-muted hover:text-dash-text"
                                                }`}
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
                                                        d="M15.182 15.182a4.5 4.5 0 0 1-6.364 0M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75Zm-.375 0h.008v.008H9.375V9.75Zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75Zm-.375 0h.008v.008h-.008V9.75Z"
                                                    />
                                                </svg>
                                            </button>
                                            <span>
                                                Enter to save · Esc ({editBody.length}/
                                                {COMMUNITY_MAX_MESSAGE_LENGTH})
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIsEditEmojiPickerOpen(false);
                                                    setIsEditing(false);
                                                }}
                                                disabled={isSavingEdit}
                                                className="px-2.5 py-1 rounded-md hover:bg-dash-panel-2 text-dash-text-muted hover:text-dash-text cursor-pointer"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void handleSaveEdit()}
                                                disabled={
                                                    !editBody.trim() || isSavingEdit
                                                }
                                                className="px-3 py-1 rounded-md bg-primary-green hover:bg-primary-green-hover text-white font-medium disabled:opacity-50 cursor-pointer"
                                            >
                                                {isSavingEdit ? "Saving..." : "Save"}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {/* Image Attachments */}
                                    {Array.isArray(message.attachmentUrls) &&
                                        message.attachmentUrls.length > 0 && (
                                            <div
                                                className={`flex flex-wrap gap-1.5 ${
                                                    message.body ? "mb-2" : "mb-1"
                                                }`}
                                            >
                                                {message.attachmentUrls
                                                    .slice(0, 3)
                                                    .map((url, idx) => (
                                                        <button
                                                            key={`${url}-${idx}`}
                                                            type="button"
                                                            onClick={() =>
                                                                onImageClick(url)
                                                            }
                                                            className="relative group/img rounded-xl overflow-hidden border border-dash-border bg-dash-panel hover:border-primary-green/60 transition-colors cursor-pointer max-w-[220px] max-h-[160px]"
                                                        >
                                                            <img
                                                                src={url}
                                                                alt={`Attachment ${
                                                                    idx + 1
                                                                }`}
                                                                loading="lazy"
                                                                className="w-full h-full max-h-[160px] object-cover group-hover/img:scale-[1.02] transition-transform"
                                                            />
                                                        </button>
                                                    ))}
                                            </div>
                                        )}

                                    {/* Text + Inline Timestamp */}
                                    {isSingleEmojiFloating ? (
                                        <div
                                            className={`flex flex-col gap-1 pr-4 ${
                                                isOwnMessage ? "items-end" : "items-start"
                                            }`}
                                        >
                                            <p className="text-[52px] leading-[58px] select-none">
                                                {message.body.trim()}
                                            </p>
                                            <span
                                                className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] text-dash-text-muted tabular-nums leading-none select-none ${
                                                    isOwnMessage
                                                        ? "bg-primary-green/15 border border-primary-green/25"
                                                        : "bg-dash-panel-2/90 border border-dash-border"
                                                }`}
                                            >
                                                {message.editedAt ? "edited · " : ""}
                                                {timeStr}
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="flex items-end justify-between gap-3 pr-4">
                                            {message.body ? (
                                                <p className={messageBodyClass}>
                                                    {emojiOnlyCount >= 2
                                                        ? message.body
                                                        : splitTextWithEmojis(
                                                              message.body
                                                          ).map((seg, idx) =>
                                                              seg.isEmoji ? (
                                                                  <span
                                                                      key={idx}
                                                                      className="text-[19px] leading-none align-[-2px]"
                                                                  >
                                                                      {seg.value}
                                                                  </span>
                                                              ) : (
                                                                  seg.value
                                                              )
                                                          )}
                                                </p>
                                            ) : (
                                                <span />
                                            )}

                                            <span className="text-[11px] text-dash-text-muted/80 tabular-nums shrink-0 leading-none pb-0.5 select-none">
                                                {message.editedAt ? "edited · " : ""}
                                                {timeStr}
                                            </span>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        {/* WhatsApp-style Popover Menu */}
                        {isMenuOpen && !message.isDeleted && !isEditing && (
                            <div
                                role="menu"
                                className={`absolute top-8 z-30 rounded-2xl bg-dash-panel border border-dash-border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100 ${
                                    isReactionPickerOpen ? "w-[300px]" : "w-64"
                                } ${isOwnMessage ? "right-0" : "left-0"}`}
                            >
                                {isReactionPickerOpen ? (
                                    <div>
                                        <div className="px-3 py-2 border-b border-dash-border/70 flex items-center justify-between bg-dash-panel-2/40 text-xs">
                                            <span className="font-semibold text-dash-text">
                                                React with emoji
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setIsReactionPickerOpen(false)
                                                }
                                                aria-label="Back to message options"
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
                                                        d="M6 18 18 6M6 6l12 12"
                                                    />
                                                </svg>
                                            </button>
                                        </div>
                                        <CommunityEmojiPicker
                                            width={300}
                                            height={340}
                                            onSelect={(emoji) => {
                                                closeMenu();
                                                onToggleReaction(message.id, emoji);
                                            }}
                                        />
                                    </div>
                                ) : (
                                    <>
                                        {/* Emoji Reaction Strip */}
                                        {isChannelJoined && (
                                            <div className="px-2.5 py-2 border-b border-dash-border/70 flex items-center justify-between gap-0.5 bg-dash-panel-2/40">
                                                {COMMUNITY_REACTION_EMOJIS.map((emoji) => (
                                                    <button
                                                        key={emoji}
                                                        type="button"
                                                        onClick={() => {
                                                            closeMenu();
                                                            onToggleReaction(
                                                                message.id,
                                                                emoji
                                                            );
                                                        }}
                                                        className="w-7 h-7 rounded-lg hover:bg-dash-panel-2 flex items-center justify-center text-sm transition-transform hover:scale-115 cursor-pointer"
                                                    >
                                                        {emoji}
                                                    </button>
                                                ))}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setIsReactionPickerOpen(true)
                                                    }
                                                    title="More reactions"
                                                    aria-label="More emoji reactions"
                                                    className="w-7 h-7 rounded-lg bg-dash-panel-2/80 hover:bg-dash-panel-3 border border-dash-border/70 flex items-center justify-center text-dash-text-muted hover:text-dash-text transition-colors cursor-pointer shrink-0"
                                                >
                                                    <svg
                                                        className="w-3.5 h-3.5"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                        strokeWidth="2.2"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            d="M12 4.5v15m7.5-7.5h-15"
                                                        />
                                                    </svg>
                                                </button>
                                            </div>
                                        )}

                                {/* Action List */}
                                <div className="p-1.5 space-y-0.5 text-xs">
                                    {canReply && (
                                        <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                                setIsMenuOpen(false);
                                                onReply(message);
                                            }}
                                            className="w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
                                        >
                                            <svg
                                                className="w-3.5 h-3.5 text-dash-text-muted"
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
                                            <span>Reply</span>
                                        </button>
                                    )}

                                    {canCopy && (
                                        <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => void handleCopyMessage()}
                                            className="w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
                                        >
                                            <svg
                                                className="w-3.5 h-3.5 text-dash-text-muted"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                                strokeWidth="2"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75"
                                                />
                                            </svg>
                                            <span>Copy</span>
                                        </button>
                                    )}

                                    {canEdit && (
                                        <button
                                            type="button"
                                            role="menuitem"
                                            onClick={handleStartEdit}
                                            className="w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
                                        >
                                            <svg
                                                className="w-3.5 h-3.5 text-dash-text-muted"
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
                                            <span>Edit</span>
                                        </button>
                                    )}

                                    {isCurrentUserAdmin && onTogglePin && (
                                        <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                                setIsMenuOpen(false);
                                                onTogglePin(message);
                                            }}
                                            className="w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
                                        >
                                            <svg
                                                className="w-3.5 h-3.5 text-dash-text-muted"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                                strokeWidth="2"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    d={
                                                        message.isPinned
                                                            ? "M12 17v5M15 9.34V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H7.89M2 2l20 20M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h11"
                                                            : "M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"
                                                    }
                                                />
                                            </svg>
                                            <span>
                                                {message.isPinned ? "Unpin" : "Pin"}
                                            </span>
                                        </button>
                                    )}

                                    {canReport && (
                                        <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                                setIsMenuOpen(false);
                                                onReport(message);
                                            }}
                                            className="w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer"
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
                                                    d="M7.498 15.25H4.372c-1.026 0-1.945-.694-2.054-1.715a12.137 12.137 0 0 1-.068-1.285c0-2.848.992-5.464 2.649-7.521C5.287 4.247 5.886 4 6.504 4h4.016a4.5 4.5 0 0 1 1.423.23l3.114 1.04a4.5 4.5 0 0 0 1.423.23h1.294M7.498 15.25c.618 0 .991.724.725 1.282A7.471 7.471 0 0 0 7.5 19.75 2.25 2.25 0 0 0 9.75 22a.75.75 0 0 0 .75-.75v-.633c0-.573.11-1.14.322-1.672.304-.76.93-1.33 1.653-1.715a9.04 9.04 0 0 0 2.86-2.4c.498-.634 1.226-1.08 2.032-1.08h.384m-10.253 1.5H9.7m8.075-9.75c.01.05.027.1.05.148.593 1.2.925 2.55.925 3.977 0 1.487-.36 2.89-.999 4.125m.023-8.25c-.076-.365.183-.75.575-.75h.908c.889 0 1.713.518 1.972 1.368.339 1.11.521 2.287.521 3.507 0 1.553-.295 3.036-.831 4.398-.306.774-1.086 1.227-1.918 1.227h-1.053c-.472 0-.745-.556-.5-.96a8.95 8.95 0 0 0 .303-.54"
                                                />
                                            </svg>
                                            <span>Report</span>
                                        </button>
                                    )}

                                    {canDelete && (
                                        <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                                setIsMenuOpen(false);
                                                onDelete(message);
                                            }}
                                            className="w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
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
                                            <span>Delete</span>
                                        </button>
                                    )}
                                </div>
                                </>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Reactions */}
                    {visibleReactions.length > 0 && (
                        <div
                            className={`mt-1 flex flex-wrap items-center gap-1 ${
                                isOwnMessage ? "justify-end" : "justify-start"
                            }`}
                        >
                            {visibleReactions.map((reaction) => (
                                <button
                                    key={reaction.emoji}
                                    type="button"
                                    disabled={!isChannelJoined}
                                    onClick={() => {
                                        if (isChannelJoined) {
                                            onToggleReaction(message.id, reaction.emoji);
                                        }
                                    }}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-colors ${
                                        isChannelJoined ? "cursor-pointer" : "cursor-default"
                                    } ${
                                        reaction.reactedByMe
                                            ? "bg-primary-green/15 border-primary-green/45 text-dash-text"
                                            : "bg-dash-panel-2 border-dash-border text-dash-text-muted" +
                                              (isChannelJoined
                                                  ? " hover:text-dash-text hover:border-dash-text-muted/40"
                                                  : "")
                                    }`}
                                >
                                    <span className="text-[14px] leading-none">
                                        {reaction.emoji}
                                    </span>
                                    <span className="font-medium tabular-nums">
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
