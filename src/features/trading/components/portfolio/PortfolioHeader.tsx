import type { FC } from "react";
import { Link } from "react-router-dom";
import { RefreshButton, SearchInput } from "@/components/ui";
import { APP_ROUTES } from "@/constants/routes";
import type { PortfolioMainTab } from "../../types";
import { PortfolioFilterPill } from "./PortfolioFilterPill";

interface PortfolioHeaderProps {
    mainTab: PortfolioMainTab;
    onChangeTab: (tab: PortfolioMainTab) => void;
    openPositionsCount: number;
    holdingsCount: number;
    searchQuery: string;
    onSearchChange: (value: string) => void;
    onRefresh: () => void;
    isFetching: boolean;
}

export const PortfolioHeader: FC<PortfolioHeaderProps> = ({
    mainTab,
    onChangeTab,
    openPositionsCount,
    holdingsCount,
    searchQuery,
    onSearchChange,
    onRefresh,
    isFetching,
}) => {
    const tabs: Array<{ key: PortfolioMainTab; label: string; count: number }> = [
        { key: "POSITIONS", label: "Positions", count: openPositionsCount },
        { key: "HOLDINGS", label: "Holdings", count: holdingsCount },
    ];

    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-dash-border shrink-0">
            <div className="flex items-center gap-2">
                {tabs.map((tab) => (
                    <PortfolioFilterPill
                        key={tab.key}
                        label={tab.label}
                        count={tab.count}
                        isActive={mainTab === tab.key}
                        onClick={() => onChangeTab(tab.key)}
                        size="md"
                    />
                ))}

                <Link
                    to={APP_ROUTES.USER.PROFILE_PNL}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border border-dash-border text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors duration-150 cursor-pointer select-none ml-1"
                    title="Open Profit & Loss Statement and trade charges transparency"
                >
                    <span>P&L Statement</span>
                    <span className="text-[10px] text-dash-text-muted">↗</span>
                </Link>

                <Link
                    to={APP_ROUTES.USER.PROFILE_TRADE_BOOK}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border border-dash-border text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors duration-150 cursor-pointer select-none"
                    title="Open Trade Execution Book"
                >
                    <span>Trade Book</span>
                    <span className="text-[10px] text-dash-text-muted">↗</span>
                </Link>
            </div>

            <div className="flex items-center gap-3">
                <SearchInput
                    variant="dash"
                    inputSize="sm"
                    value={searchQuery}
                    onChange={onSearchChange}
                    placeholder={
                        mainTab === "POSITIONS"
                            ? "Search position..."
                            : "Search holdings..."
                    }
                    containerClassName="w-48 sm:w-60"
                />

                <RefreshButton
                    variant="dash"
                    isRefreshing={isFetching}
                    onClick={onRefresh}
                    label="Refresh"
                    hideLabelOnMobile
                    title="Refresh portfolio"
                />
            </div>
        </div>
    );
};
