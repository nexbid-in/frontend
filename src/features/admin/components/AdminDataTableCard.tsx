import { useEffect, useRef, type FC, type ReactNode } from "react";
import { PaginationBar, Spinner } from "@/components/ui";

export interface AdminDataTableCardProps {
    title: string;
    subtitle: string;
    titleClassName?: string;
    isFetching?: boolean;
    isLoading?: boolean;
    showLoadingOverlay?: boolean;
    hasData: boolean;
    errorMessage?: string | null;
    onRetry?: () => void;
    loadingLabel?: string;
    emptyIcon?: ReactNode;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyActionLabel?: string;
    onEmptyAction?: () => void;
    headerActions?: ReactNode;
    filters?: ReactNode;
    page: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
    itemCount: number;
    itemLabel: string;
    onPageChange: (page: number) => void;
    viewportClassName?: string;
    paginationClassName?: string;
    children: ReactNode;
}

/**
 * Shared admin management card providing header, filter toolbar, scroll-resetting
 * table viewport, loading/error/empty states, and PaginationBar footer.
 */
export const AdminDataTableCard: FC<AdminDataTableCardProps> = ({
    title,
    subtitle,
    titleClassName = "text-base font-semibold text-text-primary tracking-tight",
    isFetching = false,
    isLoading = false,
    showLoadingOverlay,
    hasData,
    errorMessage,
    onRetry,
    loadingLabel = "Loading...",
    emptyIcon,
    emptyTitle = "No records found",
    emptyDescription,
    emptyActionLabel,
    onEmptyAction,
    headerActions,
    filters,
    page,
    totalPages,
    totalItems,
    pageSize,
    itemCount,
    itemLabel,
    onPageChange,
    viewportClassName = "h-[340px] custom-scrollbar",
    paginationClassName = "",
    children,
}) => {
    const tableContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (tableContainerRef.current) {
            tableContainerRef.current.scrollTop = 0;
        }
    }, [page]);

    const handlePageChange = (newPage: number) => {
        if (newPage < 1 || newPage > totalPages || newPage === page) return;
        onPageChange(newPage);
    };

    const renderOverlay = showLoadingOverlay ?? (isLoading && !hasData);

    return (
        <section className="rounded-xl border border-border-muted bg-card overflow-hidden shadow-xs">
            <div className="p-5 border-b border-border-muted space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className={titleClassName}>{title}</h2>
                            {isFetching && !isLoading && (
                                <span className="w-2 h-2 rounded-full bg-primary-green animate-ping" />
                            )}
                        </div>
                        <p className="text-xs text-text-secondary mt-0.5">{subtitle}</p>
                    </div>

                    {headerActions && (
                        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                            {headerActions}
                        </div>
                    )}
                </div>

                {filters}
            </div>

            <div
                ref={tableContainerRef}
                className={`overflow-x-auto overflow-y-auto relative ${viewportClassName}`}
            >
                {renderOverlay && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-card/60 backdrop-blur-xs transition-all duration-200">
                        <div className="flex flex-col items-center gap-2">
                            <Spinner variant="ring" size="xl" />
                            {loadingLabel && (
                                <span className="text-xs text-text-secondary font-medium">
                                    {loadingLabel}
                                </span>
                            )}
                        </div>
                    </div>
                )}

                {errorMessage ? (
                    <div className="flex flex-col items-center justify-center h-full min-h-[192px] text-red text-xs space-y-2 p-8">
                        <svg className="w-8 h-8 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <p className="font-medium">{errorMessage}</p>
                        {onRetry && (
                            <button
                                type="button"
                                onClick={onRetry}
                                className="px-3 py-1 rounded bg-panel-2 border border-border-muted text-text-primary text-xs hover:border-primary-green transition-colors cursor-pointer"
                            >
                                Retry
                            </button>
                        )}
                    </div>
                ) : !hasData && !isLoading ? (
                    <div className="flex flex-col items-center justify-center h-full min-h-[192px] text-text-secondary text-xs space-y-2 p-8">
                        {emptyIcon}
                        <p className="font-medium text-text-primary">{emptyTitle}</p>
                        {emptyDescription && (
                            <p className="text-[11px] text-text-secondary">{emptyDescription}</p>
                        )}
                        {emptyActionLabel && onEmptyAction && (
                            <button
                                type="button"
                                onClick={onEmptyAction}
                                className="px-3 py-1 mt-1 rounded bg-panel-2 border border-border-muted text-text-primary text-xs hover:border-primary-green transition-colors cursor-pointer"
                            >
                                {emptyActionLabel}
                            </button>
                        )}
                    </div>
                ) : (
                    children
                )}
            </div>

            <PaginationBar
                variant="admin"
                page={page}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                totalItems={totalItems}
                pageSize={pageSize}
                itemCount={itemCount}
                itemLabel={itemLabel}
                className={paginationClassName}
            />
        </section>
    );
};
