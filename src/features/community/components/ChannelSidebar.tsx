import type { FC } from "react";
import { Spinner } from "@/components/ui";
import type { CommunityChannelDTO } from "../types";
import { formatChannelPreview } from "../utils/messageFormatting";

interface ChannelSidebarProps {
    channels: CommunityChannelDTO[];
    activeChannelId: string | null;
    onlineUsersCount: number;
    isLoading: boolean;
    error: string | null;
    isMobileOpen: boolean;
    onCloseMobile: () => void;
    onSelectChannel: (channelId: string) => void;
    onRetry: () => void;
}

function ChannelIcon({ channel }: { channel: CommunityChannelDTO }) {
    if (channel.type === "ANNOUNCEMENT" || channel.isReadOnly) {
        return (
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
                    d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
                />
            </svg>
        );
    }

    if (channel.type === "TRADE_IDEAS") {
        return (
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
                    d="M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941"
                />
            </svg>
        );
    }

    return <span className="text-sm font-bold leading-none w-4 text-center shrink-0">#</span>;
}

export const ChannelSidebar: FC<ChannelSidebarProps> = ({
    channels,
    activeChannelId,
    onlineUsersCount,
    isLoading,
    error,
    isMobileOpen,
    onCloseMobile,
    onSelectChannel,
    onRetry,
}) => {
    const sidebarContent = (
        <aside className="w-72 bg-dash-sidebar border-r border-dash-border flex flex-col h-full shrink-0">
            <div className="px-4 py-3 border-b border-dash-border flex items-center justify-between">
                <div>
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-dash-text-muted">
                        Channels
                    </h2>
                    <p className="text-[11px] text-dash-text-muted/80 mt-0.5">
                        {onlineUsersCount} traders online
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onCloseMobile}
                    aria-label="Close channels drawer"
                    className="md:hidden p-1 rounded-md text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 cursor-pointer"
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
                            d="M6 18L18 6M6 6l12 12"
                        />
                    </svg>
                </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-2.5 space-y-1">
                {isLoading && channels.length === 0 ? (
                    <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-dash-text-muted">
                        <Spinner size="md" className="text-primary-green" />
                        <span>Loading channels...</span>
                    </div>
                ) : error && channels.length === 0 ? (
                    <div className="p-4 rounded-xl bg-dash-panel-2 border border-dash-border text-center space-y-2">
                        <p className="text-xs text-rose-400">{error}</p>
                        <button
                            type="button"
                            onClick={onRetry}
                            className="px-3 py-1.5 rounded-lg bg-primary-green text-white text-xs font-medium hover:bg-primary-green-hover transition-colors cursor-pointer"
                        >
                            Retry
                        </button>
                    </div>
                ) : channels.length === 0 ? (
                    <p className="py-8 text-center text-xs text-dash-text-muted">
                        No channels available.
                    </p>
                ) : (
                    channels.map((channel) => {
                        const isActive = channel.id === activeChannelId;
                        const previewText = formatChannelPreview(channel.lastMessagePreview);
                        const unread = channel.unreadCount ?? 0;

                        return (
                            <button
                                key={channel.id}
                                type="button"
                                onClick={() => {
                                    onSelectChannel(channel.id);
                                    onCloseMobile();
                                }}
                                className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer flex items-start gap-2.5 ${
                                    isActive
                                        ? "bg-dash-nav-active border-dash-border text-dash-text shadow-xs"
                                        : "bg-transparent border-transparent text-dash-text-muted hover:bg-dash-sidebar-hover hover:text-dash-text"
                                }`}
                            >
                                <div
                                    className={`mt-0.5 ${
                                        isActive
                                            ? "text-primary-green"
                                            : unread > 0
                                            ? "text-dash-text"
                                            : "text-dash-text-muted"
                                    }`}
                                >
                                    <ChannelIcon channel={channel} />
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                        <span
                                            className={`text-[13px] truncate ${
                                                isActive || unread > 0
                                                    ? "font-semibold text-dash-text"
                                                    : "font-medium"
                                            }`}
                                        >
                                            {channel.name}
                                        </span>

                                        <div className="flex items-center gap-1.5 shrink-0">
                                            {(channel.isReadOnly ||
                                                channel.type === "ANNOUNCEMENT") && (
                                                <span
                                                    title="Read-only announcement channel"
                                                    className="px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wide bg-amber-500/12 text-amber-400 border border-amber-500/25"
                                                >
                                                    RO
                                                </span>
                                            )}

                                            {unread > 0 && !isActive && (
                                                <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-primary-green text-white text-[10px] font-bold flex items-center justify-center leading-none">
                                                    {unread > 99 ? "99+" : unread}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <p className="text-[11px] text-dash-text-muted/85 truncate mt-0.5">
                                        {previewText}
                                    </p>
                                </div>
                            </button>
                        );
                    })
                )}
            </div>
        </aside>
    );

    return (
        <>
            <div className="hidden md:flex shrink-0 h-full">{sidebarContent}</div>

            {isMobileOpen && (
                <div className="md:hidden fixed inset-0 z-50 flex">
                    <div
                        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
                        onClick={onCloseMobile}
                    />
                    <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
                </div>
            )}
        </>
    );
};
