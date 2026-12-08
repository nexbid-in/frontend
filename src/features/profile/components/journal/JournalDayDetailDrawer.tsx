import { useId, type FC } from "react";
import { DrawerShell, ModalCloseButton, SideBadge, Spinner } from "@/components/ui";
import { formatCalendarDate, formatCurrencyINR, formatSplitDateTime } from "@/utils";
import { useJournalDayQuery } from "../../hooks/useJournal";
import type { JournalNote } from "../../types/journal";
import { JournalNoteCard } from "./JournalNoteCard";

interface JournalDayDetailDrawerProps {
    date: string | null;
    onClose: () => void;
    onCreateNote: (date: string, initialTradeIds?: string[]) => void;
    onEditNote: (note: JournalNote) => void;
    onDeleteNote: (note: JournalNote) => void;
}

/**
 * Right-side slide-over drawer displaying executions and journal notes for a selected calendar day.
 */
export const JournalDayDetailDrawer: FC<JournalDayDetailDrawerProps> = ({
    date,
    onClose,
    onCreateNote,
    onEditNote,
    onDeleteNote,
}) => {
    const titleId = useId();
    const { data, isLoading, error, refetch } = useJournalDayQuery(date);

    if (!date) {
        return (
            <DrawerShell isOpen={false} onClose={onClose}>
                {null}
            </DrawerShell>
        );
    }

    const summary = data?.summary;
    const trades = data?.trades ?? [];
    const notes = data?.notes ?? [];
    const netPnL = summary?.netPnL ?? 0;

    return (
        <DrawerShell
            isOpen
            onClose={onClose}
            ariaLabelledBy={titleId}
            backdropClassName="bg-black/60 backdrop-blur-xs"
            panelClassName="max-w-2xl bg-dash-panel border-l border-dash-border h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200"
        >
            <header className="p-5 border-b border-dash-border flex items-center justify-between gap-3 shrink-0 bg-dash-panel-2/50">
                <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 id={titleId} className="text-base font-bold text-dash-text tracking-tight">
                            {formatCalendarDate(date)}
                        </h3>
                        {summary && (
                            <span
                                className={`text-xs font-mono font-semibold px-2 py-0.5 rounded border ${
                                    netPnL >= 0
                                        ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                        : "bg-rose-500/15 text-rose-400 border-rose-500/30"
                                }`}
                            >
                                {formatCurrencyINR(netPnL, true)}
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-dash-text-muted mt-0.5 font-mono">{date}</p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => onCreateNote(date)}
                        className="px-3 py-1.5 rounded bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                        + Add Note
                    </button>
                    <ModalCloseButton
                        onClick={onClose}
                        ariaLabel="Close day drawer"
                        className="p-1.5 rounded-lg text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
                        iconClassName="w-5 h-5"
                    />
                </div>
            </header>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-6">
                {isLoading ? (
                    <div className="py-16 flex flex-col items-center justify-center gap-2 text-dash-text-muted text-xs">
                        <Spinner size="lg" className="text-primary-green" />
                        <span>Loading session trades and notes...</span>
                    </div>
                ) : error ? (
                    <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300 flex items-center justify-between gap-3">
                        <span>
                            {error instanceof Error ? error.message : "Failed to load day details."}
                        </span>
                        <button
                            type="button"
                            onClick={() => void refetch()}
                            className="px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-semibold cursor-pointer"
                        >
                            Retry
                        </button>
                    </div>
                ) : (
                    <>
                        {summary && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                <div className="rounded-lg border border-dash-border bg-dash-panel-2/50 p-3">
                                    <div className="text-[10px] uppercase tracking-wider text-dash-text-muted">
                                        Gross P&amp;L
                                    </div>
                                    <div
                                        className={`text-sm font-mono font-bold mt-0.5 ${
                                            summary.grossPnL >= 0
                                                ? "text-emerald-400"
                                                : "text-rose-400"
                                        }`}
                                    >
                                        {formatCurrencyINR(summary.grossPnL, true)}
                                    </div>
                                </div>
                                <div className="rounded-lg border border-dash-border bg-dash-panel-2/50 p-3">
                                    <div className="text-[10px] uppercase tracking-wider text-dash-text-muted">
                                        Charges
                                    </div>
                                    <div className="text-sm font-mono font-bold text-dash-text mt-0.5">
                                        {formatCurrencyINR(summary.totalCharges)}
                                    </div>
                                </div>
                                <div className="rounded-lg border border-dash-border bg-dash-panel-2/50 p-3">
                                    <div className="text-[10px] uppercase tracking-wider text-dash-text-muted">
                                        Net P&amp;L
                                    </div>
                                    <div
                                        className={`text-sm font-mono font-bold mt-0.5 ${
                                            summary.netPnL >= 0
                                                ? "text-emerald-400"
                                                : "text-rose-400"
                                        }`}
                                    >
                                        {formatCurrencyINR(summary.netPnL, true)}
                                    </div>
                                </div>
                                <div className="rounded-lg border border-dash-border bg-dash-panel-2/50 p-3">
                                    <div className="text-[10px] uppercase tracking-wider text-dash-text-muted">
                                        Activity
                                    </div>
                                    <div className="text-sm font-mono font-bold text-dash-text mt-0.5">
                                        {summary.tradesCount}T • {summary.notesCount}N
                                    </div>
                                </div>
                            </div>
                        )}

                        <section className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-dash-text-muted">
                                    Journal Notes ({notes.length})
                                </h4>
                            </div>

                            {notes.length === 0 ? (
                                <div className="rounded-lg border border-dashed border-dash-border bg-dash-panel-2/25 p-5 text-center space-y-2">
                                    <p className="text-xs text-dash-text-muted">
                                        No reflections logged for this trading session yet.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => onCreateNote(date)}
                                        className="px-3 py-1.5 rounded border border-primary-green/40 bg-primary-green/10 text-primary-green hover:bg-primary-green hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                                    >
                                        Write Session Note
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {notes.map((note) => (
                                        <JournalNoteCard
                                            key={note.id}
                                            note={note}
                                            showDate={false}
                                            onEdit={onEditNote}
                                            onDelete={onDeleteNote}
                                        />
                                    ))}
                                </div>
                            )}
                        </section>

                        <section className="space-y-3">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-dash-text-muted">
                                Executed Trades ({trades.length})
                            </h4>

                            {trades.length === 0 ? (
                                <div className="rounded-lg border border-dash-border bg-dash-panel-2/30 p-4 text-xs text-dash-text-muted text-center">
                                    No trades executed on this date.
                                </div>
                            ) : (
                                <div className="rounded-lg border border-dash-border overflow-x-auto">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead className="bg-dash-panel-2 border-b border-dash-border text-[10px] uppercase tracking-wider text-dash-text-muted">
                                            <tr>
                                                <th className="py-2.5 px-3">Time</th>
                                                <th className="py-2.5 px-3">Instrument</th>
                                                <th className="py-2.5 px-3">Side</th>
                                                <th className="py-2.5 px-3 text-right">Qty / Price</th>
                                                <th className="py-2.5 px-3 text-right">Net P&amp;L</th>
                                                <th className="py-2.5 px-3 text-right">Note</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-dash-border">
                                            {trades.map((trade) => {
                                                const timeInfo = formatSplitDateTime(
                                                    trade.executedAt,
                                                    { hour12: false, includeYear: false }
                                                );
                                                return (
                                                    <tr
                                                        key={trade.id}
                                                        className="hover:bg-dash-panel-2/50 transition-colors"
                                                    >
                                                        <td className="py-2.5 px-3 font-mono text-[11px] text-dash-text-muted whitespace-nowrap">
                                                            {timeInfo.time}
                                                        </td>
                                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                                            <span className="font-semibold text-dash-text">
                                                                {trade.symbol}
                                                            </span>
                                                            <span className="ml-1.5 text-[10px] px-1 py-0.2 rounded bg-dash-panel-2 border border-dash-border text-dash-text-muted">
                                                                {trade.productType}
                                                            </span>
                                                        </td>
                                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                                            <SideBadge
                                                                side={trade.side}
                                                                variant="solid-border"
                                                            />
                                                        </td>
                                                        <td className="py-2.5 px-3 text-right font-mono whitespace-nowrap">
                                                            <span className="text-dash-text">
                                                                {trade.quantity}
                                                            </span>
                                                            <span className="text-dash-text-muted">
                                                                {" "}
                                                                @ ₹{trade.price.toFixed(2)}
                                                            </span>
                                                        </td>
                                                        <td
                                                            className={`py-2.5 px-3 text-right font-mono font-semibold whitespace-nowrap ${
                                                                trade.netPnL > 0
                                                                    ? "text-emerald-400"
                                                                    : trade.netPnL < 0
                                                                    ? "text-rose-400"
                                                                    : "text-dash-text-muted"
                                                            }`}
                                                        >
                                                            {trade.netPnL === 0
                                                                ? "—"
                                                                : formatCurrencyINR(
                                                                      trade.netPnL,
                                                                      true
                                                                  )}
                                                        </td>
                                                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    onCreateNote(date, [trade.id])
                                                                }
                                                                className="px-2 py-1 text-[10px] font-medium rounded border border-dash-border bg-dash-panel-2 text-dash-text-muted hover:text-primary-green hover:border-primary-green/40 transition-colors cursor-pointer"
                                                            >
                                                                + Link Note
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    </>
                )}
            </div>

            <footer className="p-4 border-t border-dash-border bg-dash-panel-2/40 flex justify-end shrink-0">
                <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-1.5 rounded-md border border-dash-border bg-dash-panel text-xs font-medium text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
                >
                    Close
                </button>
            </footer>
        </DrawerShell>
    );
};
