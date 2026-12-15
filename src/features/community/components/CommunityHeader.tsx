import type { FC } from "react";
import { APP_ROUTES } from "@/constants/routes";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setTheme } from "@/store/uiSlice";
import { UserMenuDropdown } from "@/features/dashboard";
import type { CommunityChannelDTO } from "../types";
import type { CommunityWsStatus } from "../services/communityWebSocketService";

interface CommunityHeaderProps {
    activeChannel: CommunityChannelDTO | null;
    onlineUsersCount: number;
    channelOnlineCount: number;
    wsStatus: CommunityWsStatus;
    onOpenMobileChannels: () => void;
    onRequestSignOut: () => void;
}

const WS_STATUS_META: Record<
    CommunityWsStatus,
    { label: string; dotClass: string; textClass: string }
> = {
    connected: {
        label: "Live",
        dotClass: "bg-primary-green",
        textClass: "text-primary-green",
    },
    connecting: {
        label: "Connecting",
        dotClass: "bg-amber-400 animate-pulse",
        textClass: "text-amber-400",
    },
    disconnected: {
        label: "Reconnecting",
        dotClass: "bg-rose-400",
        textClass: "text-rose-400",
    },
};

export const CommunityHeader: FC<CommunityHeaderProps> = ({
    activeChannel,
    onlineUsersCount,
    channelOnlineCount,
    wsStatus,
    onOpenMobileChannels,
    onRequestSignOut,
}) => {
    const dispatch = useAppDispatch();
    const user = useAppSelector((state) => state.auth.user);
    const theme = useAppSelector((state) => state.ui.theme);
    const wsMeta = WS_STATUS_META[wsStatus];

    const toggleTheme = () => {
        dispatch(setTheme(theme === "dark" ? "light" : "dark"));
    };

    const terminalHref =
        user?.role === "ADMIN" ? APP_ROUTES.ADMIN.DASHBOARD : APP_ROUTES.USER.WATCHLIST;

    return (
        <header className="h-[52px] shrink-0 bg-dash-panel border-b border-dash-border px-3 sm:px-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
                <button
                    type="button"
                    onClick={onOpenMobileChannels}
                    aria-label="Toggle channels sidebar"
                    className="md:hidden p-1.5 rounded-lg text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
                >
                    <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        strokeWidth="2"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M4 6h16M4 12h16M4 18h16"
                        />
                    </svg>
                </button>

                <a
                    href={APP_ROUTES.USER.DASHBOARD}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 shrink-0 group"
                    title="Open NexBid Dashboard in a new tab"
                >
                    <span className="text-lg font-bold text-primary-green tracking-tight">
                        nexbid
                    </span>
                    <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-primary-green/12 text-primary-green border border-primary-green/25">
                        Community
                    </span>
                </a>

                {activeChannel && (
                    <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-dash-border min-w-0">
                        <span className="text-sm font-semibold text-dash-text truncate">
                            #{activeChannel.name}
                        </span>
                        {activeChannel.isReadOnly && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/25 shrink-0">
                                Read-only
                            </span>
                        )}
                        <span className="text-[11px] text-dash-text-muted shrink-0">
                            {channelOnlineCount} in channel
                        </span>
                    </div>
                )}
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
                <div
                    className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-dash-panel-2 border border-dash-border text-[11px] text-dash-text-muted"
                    title="Total traders online across Community"
                >
                    <span className={`w-1.5 h-1.5 rounded-full ${wsMeta.dotClass}`} />
                    <span className={`font-medium ${wsMeta.textClass}`}>{wsMeta.label}</span>
                    <span className="text-dash-border">·</span>
                    <span className="tabular-nums font-medium text-dash-text">
                        {onlineUsersCount} online
                    </span>
                </div>

                <a
                    href={terminalHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-dash-panel-2 hover:bg-dash-nav-active text-dash-text border border-dash-border transition-colors"
                >
                    <span>{user?.role === "ADMIN" ? "Admin Console" : "Trading Terminal"}</span>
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
                            d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                        />
                    </svg>
                </a>

                <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                    title={theme === "dark" ? "Light mode" : "Dark mode"}
                    className="p-1.5 rounded-lg text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
                >
                    {theme === "dark" ? (
                        <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="2"
                        >
                            <circle cx="12" cy="12" r="4" />
                            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                        </svg>
                    ) : (
                        <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="2"
                        >
                            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                        </svg>
                    )}
                </button>

                <UserMenuDropdown user={user} onRequestSignOut={onRequestSignOut} />
            </div>
        </header>
    );
};
