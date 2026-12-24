import type { FC } from "react";
import { Spinner } from "@/components/ui";
import { formatRelativeTime } from "@/utils";
import type { CommunityChannelDTO } from "../types";
import { formatChannelPreview } from "../utils/messageFormatting";

interface ChannelSidebarProps {
    channels: CommunityChannelDTO[];
    activeChannelId: string | null;
    isLoading: boolean;
    error: string | null;
    isMobileOpen: boolean;
    onCloseMobile: () => void;
    onSelectChannel: (channelId: string) => void;
    onRetry: () => void;
}

function ChannelIcon({
    channel,
    isActive,
}: {
    channel: CommunityChannelDTO;
    isActive: boolean;
}) {
    const baseColor = isActive ? "text-primary-green" : "text-dash-text-muted";

    if (channel.type === "ANNOUNCEMENT") {
        return (
            <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    isActive
                        ? "bg-amber-500/15 text-amber-400"
                        : "bg-dash-panel-2 text-amber-400/80"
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
                        d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 1 1 0-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38c-.551.318-1.26.117-1.527-.461a20.845 20.845 0 0 1-1.44-4.282m3.102.069a18.03 18.03 0 0 1-.59-4.59c0-1.586.205-3.124.59-4.59m0 9.18a23.848 23.848 0 0 1 8.835 2.535M10.34 6.66a23.847 23.847 0 0 0 8.835-2.535m0 0A23.74 23.74 0 0 0 18.795 3m.38 1.125a23.91 23.91 0 0 1 1.014 5.395m-1.014 8.855c-.118.38-.245.754-.38 1.125m.38-1.125a23.91 23.91 0 0 0 1.014-5.395m0-3.46c.495.413.811 1.035.811 1.73 0 .695-.316 1.317-.811 1.73m0-3.46a24.347 24.347 0 0 1 0 3.46"
                    />
                </svg>
            </div>
        );
    }

    return (
        <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-bold text-sm ${
                isActive
                    ? "bg-primary-green/15 text-primary-green"
                    : `bg-dash-panel-2 ${baseColor}`
            }`}
        >
            #
        </div>
    );
}

function AnnouncementLockIcon() {
    return (
        <svg
            className="w-3 h-3 text-amber-400/90 shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth="2"
            aria-label="Read-only channel"
        >
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
            />
        </svg>
    );
}

export const ChannelSidebar: FC<ChannelSidebarProps> = ({
    channels,
    activeChannelId,
    isLoading,
    error,
    isMobileOpen,
    onCloseMobile,
    onSelectChannel,
    onRetry,
}) => {
    const joinedChannels = channels.filter((c) => c.isJoined);
    const discoverChannels = channels.filter((c) => !c.isJoined);

    const renderJoinedChannelButton = (channel: CommunityChannelDTO) => {
        const isActive = channel.id === activeChannelId;
        const previewText = formatChannelPreview(channel.lastMessagePreview);
        const unread = channel.unreadCount ?? 0;
        const timeLabel = channel.lastMessageAt
            ? formatRelativeTime(channel.lastMessageAt)
            : "";

        return (
            <button
                key={channel.id}
                type="button"
                onClick={() => {
                    onSelectChannel(channel.id);
                    onCloseMobile();
                }}
                className={`group relative w-full text-left px-2.5 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                    isActive
                        ? "bg-dash-nav-active border-dash-border text-dash-text shadow-xs"
                        : "bg-transparent border-transparent text-dash-text-muted hover:bg-dash-sidebar-hover hover:text-dash-text"
                }`}
            >
                {isActive && (
                    <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-primary-green" />
                )}

                <ChannelIcon channel={channel} isActive={isActive} />

                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                            <span
                                className={`text-[13px] truncate ${
                                    isActive || unread > 0
                                        ? "font-semibold text-dash-text"
                                        : "font-medium text-dash-text/90"
                                }`}
                            >
                                {channel.name}
                            </span>
                            {channel.type === "ANNOUNCEMENT" && <AnnouncementLockIcon />}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                            {unread > 0 && !isActive ? (
                                <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-primary-green text-white text-[10px] font-bold flex items-center justify-center leading-none">
                                    {unread > 99 ? "99+" : unread}
                                </span>
                            ) : (
                                timeLabel && (
                                    <span className="text-[10px] text-dash-text-muted/70 tabular-nums">
                                        {timeLabel}
                                    </span>
                                )
                            )}
                        </div>
                    </div>

                    <p
                        className={`text-[11px] truncate mt-0.5 ${
                            unread > 0 && !isActive
                                ? "text-dash-text/90 font-medium"
                                : "text-dash-text-muted/80"
                        }`}
                    >
                        {previewText}
                    </p>
                </div>
            </button>
        );
    };

    const renderDiscoverChannelItem = (channel: CommunityChannelDTO) => {
        const isActive = channel.id === activeChannelId;

        return (
            <button
                key={channel.id}
                type="button"
                onClick={() => {
                    onSelectChannel(channel.id);
                    onCloseMobile();
                }}
                className={`group relative w-full text-left px-2.5 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                    isActive
                        ? "bg-dash-nav-active border-dash-border text-dash-text shadow-xs"
                        : "bg-transparent border-transparent text-dash-text-muted hover:bg-dash-sidebar-hover hover:text-dash-text"
                }`}
            >
                {isActive && (
                    <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-primary-green" />
                )}

                <ChannelIcon channel={channel} isActive={isActive} />

                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <span
                            className={`text-[13px] truncate ${
                                isActive
                                    ? "font-semibold text-dash-text"
                                    : "font-medium text-dash-text/90"
                            }`}
                        >
                            {channel.name}
                        </span>
                        {channel.type === "ANNOUNCEMENT" && <AnnouncementLockIcon />}
                    </div>

                    <p className="text-[11px] text-dash-text-muted/80 truncate mt-0.5">
                        {channel.description?.trim() || "Preview channel"}
                    </p>
                </div>
            </button>
        );
    };

    const renderSidebarContent = (isDrawer: boolean) => (
        <aside
            className={`w-72 bg-dash-panel flex flex-col h-full shrink-0 overflow-hidden ${
                isDrawer
                    ? "border-r border-dash-border"
                    : "border border-dash-border rounded-xl shadow-sm"
            }`}
        >
            <div className="h-[56px] shrink-0 px-4 border-b border-dash-border flex items-center justify-between">
                <h2 className="text-sm font-semibold text-dash-text">
                    Community Channels
                </h2>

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

            <div className="flex-1 overflow-y-auto custom-scrollbar p-2.5 space-y-4">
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
                    <>
                        {/* Joined Channels */}
                        <div className="space-y-1.5">
                            <div className="px-2.5 flex items-center justify-between">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-dash-text-muted/75">
                                    Joined Channels
                                </p>
                                <span className="text-[10px] text-dash-text-muted/70 tabular-nums">
                                    {joinedChannels.length}
                                </span>
                            </div>

                            {joinedChannels.length === 0 ? (
                                <div className="mx-1 p-3 rounded-xl bg-dash-panel-2/60 border border-dash-border/70 text-[11px] text-dash-text-muted leading-relaxed">
                                    You haven&apos;t joined any channels yet. Pick a
                                    channel below to join and start chatting.
                                </div>
                            ) : (
                                <div className="space-y-0.5">
                                    {joinedChannels.map(renderJoinedChannelButton)}
                                </div>
                            )}
                        </div>

                        {/* Discover / Other Channels */}
                        {discoverChannels.length > 0 && (
                            <div className="space-y-1.5 pt-1 border-t border-dash-border/60">
                                <div className="px-2.5 pt-2 flex items-center justify-between">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-dash-text-muted/75">
                                        Discover Channels
                                    </p>
                                    <span className="text-[10px] text-dash-text-muted/70 tabular-nums">
                                        {discoverChannels.length}
                                    </span>
                                </div>
                                <div className="space-y-1.5">
                                    {discoverChannels.map(renderDiscoverChannelItem)}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </aside>
    );

    return (
        <>
            <div className="hidden md:flex shrink-0 h-full">
                {renderSidebarContent(false)}
            </div>

            {isMobileOpen && (
                <div className="md:hidden fixed inset-0 z-50 flex">
                    <div
                        className="fixed inset-0 bg-black/65"
                        onClick={onCloseMobile}
                    />
                    <div className="relative z-10 h-full">
                        {renderSidebarContent(true)}
                    </div>
                </div>
            )}
        </>
    );
};
