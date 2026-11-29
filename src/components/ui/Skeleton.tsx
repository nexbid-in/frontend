import type { FC } from "react";

export interface SkeletonRowsProps {
    rows?: number;
    rowHeightClassName?: string;
    columnWidths?: string[];
    className?: string;
}

const DEFAULT_COLUMN_WIDTHS = ["w-28", "w-20", "w-16", "w-24", "w-20"];

/**
 * Repeating skeleton placeholder bars for paginated tables and drawers.
 */
export const SkeletonRows: FC<SkeletonRowsProps> = ({
    rows = 5,
    rowHeightClassName = "h-11",
    columnWidths = DEFAULT_COLUMN_WIDTHS,
    className = "space-y-3 py-4",
}) => {
    return (
        <div className={className} aria-hidden="true">
            {Array.from({ length: rows }, (_, rowIndex) => (
                <div
                    key={rowIndex}
                    className={`${rowHeightClassName} rounded bg-dash-panel-2/60 border border-dash-border/40 animate-pulse flex items-center px-4 justify-between`}
                >
                    {columnWidths.map((widthClass, colIndex) => (
                        <div key={colIndex} className={`h-3 ${widthClass} bg-dash-border/60 rounded`} />
                    ))}
                </div>
            ))}
        </div>
    );
};

export interface SkeletonCardGridProps {
    cards?: number;
    gridClassName?: string;
    variant?: "admin-kpi" | "dash-inline";
}

/**
 * Skeleton placeholder grid for KPI cards and summary metric rows.
 */
export const SkeletonCardGrid: FC<SkeletonCardGridProps> = ({
    cards = 4,
    gridClassName = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5",
    variant = "admin-kpi",
}) => {
    if (variant === "dash-inline") {
        return (
            <div
                className="p-5 sm:py-6 px-6 sm:px-10 md:px-16 lg:px-24 xl:px-32 bg-dash-panel border border-dash-border rounded-lg animate-pulse"
                aria-hidden="true"
            >
                <div className={gridClassName}>
                    {Array.from({ length: cards }, (_, idx) => (
                        <div key={idx} className="flex flex-col space-y-2">
                            <div className="h-3 bg-dash-panel-2 rounded w-20" />
                            <div className="h-7 bg-dash-panel-2 rounded w-28" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className={gridClassName} aria-hidden="true">
            {Array.from({ length: cards }, (_, idx) => (
                <div
                    key={idx}
                    className="rounded-xl border border-border-muted bg-card p-4 animate-pulse h-24 flex flex-col justify-between"
                >
                    <div className="h-3 w-20 bg-panel-2 rounded" />
                    <div className="h-6 w-28 bg-panel-2 rounded" />
                </div>
            ))}
        </div>
    );
};

export interface SkeletonTableProps {
    rows?: number;
}

/**
 * Loading skeleton matching bordered dashboard data tables with toolbar and row placeholders.
 */
export const SkeletonTable: FC<SkeletonTableProps> = ({ rows = 5 }) => {
    return (
        <div
            className="bg-dash-panel border border-dash-border rounded-lg p-5 animate-pulse space-y-4"
            aria-hidden="true"
        >
            <div className="h-9 bg-dash-panel-2 rounded w-60" />
            <div className="h-10 bg-dash-panel-2 rounded w-full" />
            <div className="space-y-2">
                {Array.from({ length: rows }, (_, idx) => (
                    <div key={idx} className="h-12 bg-dash-panel-2 rounded w-full" />
                ))}
            </div>
        </div>
    );
};
