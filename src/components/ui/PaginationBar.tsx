import type { FC, ReactNode } from "react";

export type PaginationBarVariant = "dash" | "admin";
export type PaginationBarMode = "simple" | "numbered";

export interface PaginationBarProps {
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    variant?: PaginationBarVariant;
    mode?: PaginationBarMode;
    isLoading?: boolean;
    summary?: ReactNode;
    totalItems?: number;
    pageSize?: number;
    itemCount?: number;
    itemLabel?: string;
    rightAction?: ReactNode;
    hideControlsOnSinglePage?: boolean;
    maxVisiblePages?: number;
    className?: string;
}

function getVisiblePageNumbers(
    page: number,
    totalPages: number,
    maxVisible: number
): number[] {
    const safeTotal = Math.max(1, totalPages);
    const count = Math.min(maxVisible, safeTotal);
    const half = Math.floor(count / 2);

    let start = 1;
    if (safeTotal > count && page > half + 1) {
        start = Math.min(page - half, safeTotal - count + 1);
    }

    return Array.from({ length: count }, (_, idx) => start + idx);
}

/**
 * Unified pagination footer supporting Prev/Next ("simple") and windowed page numbers ("numbered").
 */
export const PaginationBar: FC<PaginationBarProps> = ({
    page,
    totalPages,
    onPageChange,
    variant = "dash",
    mode = "simple",
    isLoading = false,
    summary,
    totalItems,
    pageSize,
    itemCount,
    itemLabel = "items",
    rightAction,
    hideControlsOnSinglePage = false,
    maxVisiblePages = 5,
    className = "",
}) => {
    const safeTotalPages = Math.max(1, totalPages);
    const isPrevDisabled = page <= 1 || isLoading;
    const isNextDisabled = page >= safeTotalPages || totalPages === 0 || isLoading;
    const showControls = !hideControlsOnSinglePage || safeTotalPages > 1;

    const isAdmin = variant === "admin";
    const containerBase = isAdmin
        ? "p-4 border-t border-border-muted flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-secondary"
        : "p-4 sm:px-6 sm:py-3.5 border-t border-dash-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-dash-text-muted select-none shrink-0";

    const navButtonClass = isAdmin
        ? "p-1.5 rounded-lg border border-border-muted bg-panel-2 text-text-secondary hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        : mode === "numbered"
        ? "w-8 h-8 rounded border border-dash-border flex items-center justify-center hover:bg-dash-panel-2 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors text-dash-text"
        : "p-1.5 rounded-lg border border-dash-border bg-dash-card text-dash-text-muted hover:text-dash-text disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer";

    const resolvedSummary = (() => {
        if (summary !== undefined) return summary;
        if (totalItems === undefined || pageSize === undefined) return null;
        const start = totalItems > 0 && (itemCount ?? totalItems) > 0 ? (page - 1) * pageSize + 1 : 0;
        const end = Math.min(page * pageSize, totalItems);
        const strongClass = isAdmin ? "font-semibold text-text-primary" : "font-semibold text-dash-text";
        return (
            <div>
                Showing <span className={strongClass}>{start}</span> to{" "}
                <span className={strongClass}>{end}</span> of{" "}
                <span className={strongClass}>{totalItems}</span> {itemLabel}
            </div>
        );
    })();

    const visiblePages =
        mode === "numbered" ? getVisiblePageNumbers(page, totalPages, maxVisiblePages) : [];

    return (
        <div className={`${containerBase} ${className}`}>
            <div>{resolvedSummary}</div>

            <div className="flex items-center gap-2 self-center sm:self-auto">
                {showControls && (
                    <div className={`flex items-center ${mode === "numbered" ? "gap-1" : "gap-1.5"}`}>
                        <button
                            type="button"
                            onClick={() => onPageChange(Math.max(1, page - 1))}
                            disabled={isPrevDisabled}
                            className={navButtonClass}
                            aria-label="Previous page"
                        >
                            {mode === "numbered" ? (
                                "‹"
                            ) : (
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                                </svg>
                            )}
                        </button>

                        {mode === "numbered" ? (
                            visiblePages.map((pageNum) => {
                                const isActive = pageNum === page;
                                return (
                                    <button
                                        key={pageNum}
                                        type="button"
                                        onClick={() => onPageChange(pageNum)}
                                        className={`w-8 h-8 rounded border text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer ${
                                            isActive
                                                ? "border-primary-green text-primary-green bg-primary-green/10"
                                                : "border-dash-border text-dash-text hover:bg-dash-panel-2"
                                        }`}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })
                        ) : (
                            <span
                                className={`px-2 font-medium ${
                                    isAdmin ? "" : "text-dash-text"
                                }`}
                            >
                                Page {page} of {safeTotalPages}
                            </span>
                        )}

                        <button
                            type="button"
                            onClick={() => onPageChange(Math.min(safeTotalPages, page + 1))}
                            disabled={isNextDisabled}
                            className={navButtonClass}
                            aria-label="Next page"
                        >
                            {mode === "numbered" ? (
                                "›"
                            ) : (
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                                </svg>
                            )}
                        </button>
                    </div>
                )}

                {rightAction}
            </div>
        </div>
    );
};
