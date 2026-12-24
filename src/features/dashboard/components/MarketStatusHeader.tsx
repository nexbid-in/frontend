import { useState, useEffect, type FC } from "react";
import { RefreshButton } from "@/components/ui";
import type { DashboardMarketStatus, DashboardUserProfile } from "../types";

interface MarketStatusHeaderProps {
    user?: DashboardUserProfile;
    marketStatus?: DashboardMarketStatus;
    initialTime?: string;
    isFetching?: boolean;
    onRefresh: () => void;
}

function getFormattedIstTime(): string {
    try {
        const formatter = new Intl.DateTimeFormat("en-IN", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
        });
        return `${formatter.format(new Date())} IST`;
    } catch {
        const now = new Date();
        const utc = now.getTime() + now.getTimezoneOffset() * 60000;
        const ist = new Date(utc + 3600000 * 5.5);
        const hours = String(ist.getHours()).padStart(2, "0");
        const minutes = String(ist.getMinutes()).padStart(2, "0");
        return `${hours}:${minutes} IST`;
    }
}

const LiveIstTime: FC<{ initialTime?: string }> = ({ initialTime }) => {
    const [time, setTime] = useState<string>(() => initialTime || getFormattedIstTime());

    useEffect(() => {
        const timer = setInterval(() => {
            setTime(getFormattedIstTime());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    return (
        <span className="text-xs sm:text-sm font-mono text-dash-text-muted select-none">
            {time}
        </span>
    );
};

export const MarketStatusHeader: FC<MarketStatusHeaderProps> = ({
    user,
    marketStatus,
    initialTime,
    isFetching = false,
    onRefresh,
}) => {
    const userName = user?.name ? user.name.split(" ")[0] : "Trader";
    const resolvedInitialTime = initialTime ?? marketStatus?.currentIstTime;

    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-dash-border">
            <div>
                <h1 className="text-xl sm:text-2xl font-bold text-dash-text tracking-tight flex items-center gap-2">
                    <span>Hi, {userName}</span>
                    <span className="text-xl">👋</span>
                </h1>
                <p className="text-xs text-dash-text-muted mt-0.5">
                    Welcome to your trading dashboard overview.
                </p>
            </div>

            <div className="flex items-center gap-3 self-start sm:self-auto">
                <LiveIstTime initialTime={resolvedInitialTime} />

                <RefreshButton
                    variant="dash"
                    compact
                    isRefreshing={isFetching}
                    onClick={onRefresh}
                    title="Refresh dashboard metrics"
                    aria-label="Refresh dashboard metrics"
                    className="rounded-lg bg-dash-panel-2 hover:bg-dash-panel"
                    iconClassName="w-4 h-4"
                />
            </div>
        </div>
    );
};
