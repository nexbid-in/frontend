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
                                d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"
                            />
                        </svg>
                    </span>

                    <div className="min-w-0 flex-1 flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-primary-green tabular-nums shrink-0 whitespace-nowrap">
                            ({pinnedMessages.length})
                        </span>
                        <span className="text-xs font-medium text-dash-text shrink-0 whitespace-nowrap">
                            {formatUserDisplayName(latestPinned.sender)}:
                        </span>
                        <span className="text-xs text-dash-text-muted truncate min-w-0 flex-1">
                            {latestPinned.body || "Attachment"}
                        </span>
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

                            {isAdmin && (
                                <button
                                    type="button"
                                    onClick={() => onUnpin(msg.id)}
                                    title="Unpin message"
                                    aria-label="Unpin message"
                                    className="p-1.5 rounded-lg text-dash-text-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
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
                                            d="M12 17v5M15 9.34V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H7.89M2 2l20 20M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h11"
                                        />
                                    </svg>
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
