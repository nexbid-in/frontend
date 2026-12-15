import type { FC } from "react";
import { APP_ROUTES } from "@/constants/routes";
import { useAppSelector } from "@/store/hooks";
import { UserMenuDropdown } from "@/features/dashboard";
import type { CommunityWsStatus } from "../services/communityWebSocketService";

interface CommunityHeaderProps {
    onlineUsersCount: number;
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
    onlineUsersCount,
    wsStatus,
    onOpenMobileChannels,
    onRequestSignOut,
}) => {
    const user = useAppSelector((state) => state.auth.user);
    const wsMeta = WS_STATUS_META[wsStatus];

    return (
        <header className="h-[54px] shrink-0 bg-dash-panel border-b border-dash-border">
            <div className="w-full max-w-7xl mx-auto h-full px-2.5 flex items-center justify-between gap-3">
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
                        className="flex items-center gap-2 shrink-0"
                        title="Open NexBid Dashboard in a new tab"
                    >
                        <span className="text-xl font-bold text-primary-green tracking-tight">
                            nexbid
                        </span>
                        <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-primary-green/12 text-primary-green border border-primary-green/25">
                            Community
                        </span>
                    </a>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                    <div
                        className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-dash-panel-2 border border-dash-border text-[11px]"
                        title="Traders online across NexBid Community"
                    >
                        <span className={`w-1.5 h-1.5 rounded-full ${wsMeta.dotClass}`} />
                        <span className={`font-semibold ${wsMeta.textClass}`}>
                            {wsMeta.label}
                        </span>
                        <span className="text-dash-border">·</span>
                        <span className="tabular-nums text-dash-text font-medium">
                            {onlineUsersCount} online
                        </span>
                    </div>

                    <UserMenuDropdown user={user} onRequestSignOut={onRequestSignOut} />
                </div>
            </div>
        </header>
    );
};
