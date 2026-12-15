import {
    Fragment,
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type FC,
} from "react";
import { Spinner } from "@/components/ui";
import type {
    EditCommunityMessageInput,
    ScrollSignal,
} from "../hooks/useCommunityChat";
import type { CommunityMessageDTO } from "../types";
import {
    formatCommunityDateDivider,
    getLocalDateKey,
} from "../utils/messageFormatting";
import { MessageItem } from "./MessageItem";

interface MessageThreadProps {
    messages: CommunityMessageDTO[];
    currentUserId?: string;
    isCurrentUserAdmin: boolean;
    isLoading: boolean;
    isLoadingOlder: boolean;
    hasMore: boolean;
    error: string | null;
    typingUsers: Array<{ userId: string; name: string }>;
    scrollSignal: ScrollSignal;
    highlightedMessageId: string | null;
    onLoadOlder: () => Promise<void>;
    onRetry: () => void;
    onReply: (message: CommunityMessageDTO) => void;
    onEdit: (messageId: string, input: EditCommunityMessageInput) => Promise<boolean>;
    onDelete: (message: CommunityMessageDTO) => void;
    onToggleReaction: (messageId: string, emoji: string) => void;
    onTogglePin?: (message: CommunityMessageDTO) => void;
    onReport: (message: CommunityMessageDTO) => void;
    onSymbolClick: (symbol: string) => void;
    onImageClick: (url: string) => void;
    onJumpToMessage: (messageId: string) => void;
}

export const MessageThread: FC<MessageThreadProps> = ({
    messages,
    currentUserId,
    isCurrentUserAdmin,
    isLoading,
    isLoadingOlder,
    hasMore,
    error,
    typingUsers,
    scrollSignal,
    highlightedMessageId,
    onLoadOlder,
    onRetry,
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
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const prevScrollHeightRef = useRef<number | null>(null);
    const isNearBottomRef = useRef(true);
    const [showJumpToBottom, setShowJumpToBottom] = useState(false);

    const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
        const el = scrollContainerRef.current;
        if (!el) return;
        el.scrollTo({ top: el.scrollHeight, behavior });
        isNearBottomRef.current = true;
        setShowJumpToBottom(false);
    }, []);

    // Preserve scroll position after prepending older messages
    useLayoutEffect(() => {
        const el = scrollContainerRef.current;
        if (el && prevScrollHeightRef.current !== null) {
            const delta = el.scrollHeight - prevScrollHeightRef.current;
            el.scrollTop = delta;
            prevScrollHeightRef.current = null;
        }
    }, [messages]);

    useEffect(() => {
        if (scrollSignal.mode === "none") return;
        if (scrollSignal.mode === "bottom") {
            requestAnimationFrame(() => scrollToBottom("auto"));
        } else if (scrollSignal.mode === "if-near-bottom" && isNearBottomRef.current) {
            requestAnimationFrame(() => scrollToBottom("smooth"));
        }
    }, [scrollSignal, scrollToBottom]);

    const handleTriggerLoadOlder = useCallback(async () => {
        const el = scrollContainerRef.current;
        if (el) {
            prevScrollHeightRef.current = el.scrollHeight;
        }
        await onLoadOlder();
    }, [onLoadOlder]);

    const handleScroll = () => {
        const el = scrollContainerRef.current;
        if (!el) return;

        const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
        const nearBottom = distanceFromBottom < 120;
        isNearBottomRef.current = nearBottom;
        setShowJumpToBottom(!nearBottom && messages.length > 0);

        if (el.scrollTop < 72 && hasMore && !isLoadingOlder && !isLoading) {
            void handleTriggerLoadOlder();
        }
    };

    const formatTypingText = () => {
        if (typingUsers.length === 0) return null;
        if (typingUsers.length === 1) return `${typingUsers[0].name} is typing...`;
        if (typingUsers.length === 2) {
            return `${typingUsers[0].name} and ${typingUsers[1].name} are typing...`;
        }
        return `${typingUsers.length} traders are typing...`;
    };

    const typingText = formatTypingText();

    if (isLoading && messages.length === 0) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center gap-2.5 text-xs text-dash-text-muted">
                <Spinner size="lg" className="text-primary-green" />
                <span>Loading messages...</span>
            </div>
        );
    }

    if (error && messages.length === 0) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
                <p className="text-xs text-rose-400">{error}</p>
                <button
                    type="button"
                    onClick={onRetry}
                    className="px-3.5 py-1.5 rounded-lg bg-primary-green hover:bg-primary-green-hover text-white text-xs font-medium cursor-pointer"
                >
                    Retry
                </button>
            </div>
        );
    }

    return (
        <div className="relative flex-1 min-h-0 flex flex-col">
            <div
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto custom-scrollbar px-2 sm:px-4 py-4 space-y-1"
            >
                {hasMore && (
                    <div className="flex justify-center pb-3">
                        <button
                            type="button"
                            onClick={() => void handleTriggerLoadOlder()}
                            disabled={isLoadingOlder}
                            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-dash-panel-2 border border-dash-border text-xs font-medium text-dash-text-muted hover:text-dash-text transition-colors disabled:opacity-50 cursor-pointer"
                        >
                            {isLoadingOlder ? (
                                <>
                                    <Spinner size="sm" />
                                    <span>Loading older messages...</span>
                                </>
                            ) : (
                                <span>Load older messages</span>
                            )}
                        </button>
                    </div>
                )}

                {messages.length === 0 ? (
                    <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-6">
                        <div className="w-12 h-12 rounded-2xl bg-dash-panel-2 border border-dash-border flex items-center justify-center text-dash-text-muted mb-3">
                            <svg
                                className="w-6 h-6"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="1.6"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z"
                                />
                            </svg>
                        </div>
                        <p className="text-sm font-semibold text-dash-text">
                            No messages in this channel yet
                        </p>
                        <p className="text-xs text-dash-text-muted mt-1 max-w-sm">
                            Start the conversation or share a $SYMBOL trade idea below.
                        </p>
                    </div>
                ) : (
                    messages.map((msg, index) => {
                        const dateKey = getLocalDateKey(msg.createdAt);
                        const prevKey =
                            index > 0 ? getLocalDateKey(messages[index - 1].createdAt) : "";
                        const showDivider = Boolean(dateKey) && dateKey !== prevKey;

                        return (
                            <Fragment key={msg.id}>
                                {showDivider && (
                                    <div className="flex items-center gap-3 py-2 px-2">
                                        <div className="flex-1 h-px bg-dash-border/70" />
                                        <span className="px-2.5 py-0.5 rounded-full bg-dash-panel-2 border border-dash-border text-[10px] font-semibold text-dash-text-muted">
                                            {formatCommunityDateDivider(msg.createdAt)}
                                        </span>
                                        <div className="flex-1 h-px bg-dash-border/70" />
                                    </div>
                                )}

                                <MessageItem
                                    message={msg}
                                    currentUserId={currentUserId}
                                    isCurrentUserAdmin={isCurrentUserAdmin}
                                    isHighlighted={highlightedMessageId === msg.id}
                                    onReply={onReply}
                                    onEdit={onEdit}
                                    onDelete={onDelete}
                                    onToggleReaction={onToggleReaction}
                                    onTogglePin={onTogglePin}
                                    onReport={onReport}
                                    onSymbolClick={onSymbolClick}
                                    onImageClick={onImageClick}
                                    onJumpToMessage={onJumpToMessage}
                                />
                            </Fragment>
                        );
                    })
                )}
            </div>

            {/* Typing Indicator */}
            {typingText && (
                <div className="px-5 py-1 text-[11px] text-dash-text-muted flex items-center gap-2 shrink-0">
                    <span className="inline-flex gap-0.5">
                        <span className="w-1 h-1 rounded-full bg-primary-green animate-bounce" />
                        <span className="w-1 h-1 rounded-full bg-primary-green animate-bounce [animation-delay:120ms]" />
                        <span className="w-1 h-1 rounded-full bg-primary-green animate-bounce [animation-delay:240ms]" />
                    </span>
                    <span>{typingText}</span>
                </div>
            )}

            {/* Jump to bottom floating pill */}
            {showJumpToBottom && (
                <button
                    type="button"
                    onClick={() => scrollToBottom("smooth")}
                    className="absolute bottom-4 right-5 px-3 py-1.5 rounded-full bg-dash-panel border border-dash-border shadow-lg text-xs font-medium text-dash-text hover:border-primary-green/50 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                    <span>Latest messages</span>
                    <svg
                        className="w-3.5 h-3.5 text-primary-green"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        strokeWidth="2"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="m19 9-7 7-7-7"
                        />
                    </svg>
                </button>
            )}
        </div>
    );
};
