import type { FC, ReactNode } from "react";
import { Link } from "react-router-dom";

interface DashboardOverviewSectionProps {
    title: string;
    count?: number;
    viewAllTo?: string;
    viewAllLabel?: string;
    isLoading?: boolean;
    skeletonCount?: number;
    children: ReactNode;
}

export const DashboardOverviewSection: FC<DashboardOverviewSectionProps> = ({
    title,
    count,
    viewAllTo,
    viewAllLabel,
    isLoading = false,
    skeletonCount = 3,
    children,
}) => {
    if (isLoading) {
        return (
            <div className="flex flex-col space-y-3 animate-pulse">
                <div className="flex justify-between items-center">
                    <div className="h-4 bg-dash-panel-2 rounded w-20" />
                    {viewAllTo && <div className="h-4 bg-dash-panel-2 rounded w-20" />}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
                    {Array.from({ length: skeletonCount }, (_, i) => (
                        <div key={i} className="space-y-2">
                            <div className="h-3 bg-dash-panel-2 rounded w-20" />
                            <div className="h-7 bg-dash-panel-2 rounded w-28" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-dash-text tracking-tight">
                        {title}
                    </span>
                    {count !== undefined && (
                        <span className="text-xs font-mono text-dash-text-muted">
                            ({count})
                        </span>
                    )}
                </div>

                {viewAllTo && viewAllLabel && (
                    <Link
                        to={viewAllTo}
                        className="text-xs text-blue-500 hover:text-blue-400 font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                        <span>{viewAllLabel}</span>
                        <span>↗</span>
                    </Link>
                )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
                {children}
            </div>
        </div>
    );
};
