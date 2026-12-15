import { useState, type FC } from "react";
import type { CommunityMessageDTO } from "../types";
import { formatCommunityTime, formatUserDisplayName } from "../utils/messageFormatting";

interface PinnedMessagesBarProps {
    pinnedMessages: CommunityMessageDTO[];
    isAdmin: boolean;
    onUnpin: (messageId: string) => void;
    onJumpToMessage?: (messageId: string) => void;
}

export const PinnedMessagesBar: FC<PinnedMessagesBarProps> = ({
    pinnedMessages,
    isAdmin,
    onUnpin,
    onJumpToMessage,
}) => {
    const [isExpanded, setIsExpanded] = useState(false);

    if (pinnedMessages.length === 0) return null;

    const latestPinned = pinnedMessages[0];

    return (
        <div className="bg-dash-panel border-b border-dash-border shrink-0">
            <div className="px-4 py-2 flex items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={() => setIsExpanded((prev) => !prev)}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer group"
                >
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-primary-green/12 text-primary-green shrink-0">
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
                    </span>

                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] font-semibold text-primary-green uppercase tracking-wide">
                                Pinned ({pinnedMessages.length})
                            </span>
                            <span className="text-xs font-medium text-dash-text truncate">
                                {formatUserDisplayName(latestPinned.sender)}:
                            </span>
                            <span className="text-xs text-dash-text-muted truncate">
                                {latestPinned.body || "Attachment"}
                            </span>
                        </div>
                    </div>

                    <svg
                        className={`w-4 h-4 text-dash-text-muted group-hover:text-dash-text transition-transform shrink-0 ${
                            isExpanded ? "rotate-180" : ""
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        strokeWidth="2"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" d="m19 9-7 7-7-7" />
                    </svg>
                </button>
            </div>

            {isExpanded && (
                <div className="px-4 pb-3 space-y-2 max-h-56 overflow-y-auto custom-scrollbar border-t border-dash-border/60 pt-2 bg-dash-panel-2/40">
                    {pinnedMessages.map((msg) => (
                        <div
                            key={msg.id}
                            className="p-2.5 rounded-lg bg-dash-panel border border-dash-border flex items-start justify-between gap-3"
                        >
                            <div
                                className="min-w-0 flex-1 cursor-pointer"
                                onClick={() => onJumpToMessage?.(msg.id)}
                            >
                                <div className="flex items-center gap-2 text-[11px]">
                                    <span className="font-semibold text-dash-text">
                                        {formatUserDisplayName(msg.sender)}
                                    </span>
                                    <span className="text-dash-text-muted">
                                        {formatCommunityTime(msg.createdAt)}
                                    </span>
                                </div>
                                <p className="text-xs text-dash-text/90 mt-1 break-words line-clamp-3">
                                    {msg.body}
                                </p>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                                {onJumpToMessage && (
                                    <button
                                        type="button"
                                        onClick={() => onJumpToMessage(msg.id)}
                                        className="px-2 py-1 rounded text-[11px] font-medium text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
                                    >
                                        Jump
                                    </button>
                                )}
                                {isAdmin && (
                                    <button
                                        type="button"
                                        onClick={() => onUnpin(msg.id)}
                                        className="px-2 py-1 rounded text-[11px] font-medium text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                    >
                                        Unpin
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
