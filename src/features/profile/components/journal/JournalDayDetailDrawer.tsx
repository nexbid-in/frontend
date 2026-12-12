import { useId, useState, type FC } from "react";
import { DrawerShell, SideBadge, Spinner } from "@/components/ui";
import {
    formatCalendarDate,
    formatCurrencyINR,
    formatDateTimeINR,
    formatSplitDateTime,
} from "@/utils";
import { useJournalDayQuery } from "../../hooks/useJournal";
import type { JournalNote } from "../../types/journal";
import { MOOD_META_MAP, formatOrderTypeLabel } from "./journalConstants";
import { JournalNoteCard } from "./JournalNoteCard";

interface JournalDayDetailDrawerProps {
    date: string | null;
    onClose: () => void;
    onCreateNote: (date: string, initialTradeIds?: string[]) => void;
    onEditNote: (note: JournalNote) => void;
    onDeleteNote: (note: JournalNote) => void;
}

const formatFullDrawerDate = (isoDate: string): string => {
    const parsed = new Date(`${isoDate}T00:00:00+05:30`);
    if (Number.isNaN(parsed.getTime())) return formatCalendarDate(isoDate);
    return new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata",
    }).format(parsed);
};

/**
 * Right-side slide-over drawer displaying executions and journal notes for a selected calendar day,
 * with inline drill-down into a note's full details.
 */
export const JournalDayDetailDrawer: FC<JournalDayDetailDrawerProps> = ({
    date,
    onClose,
    onCreateNote,
    onEditNote,
    onDeleteNote,
}) => {
    const titleId = useId();
    const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
    const [prevDate, setPrevDate] = useState<string | null>(date);
    if (prevDate !== date) {
        setPrevDate(date);
        setActiveNoteId(null);
    }

    const { data, isLoading, error, refetch } = useJournalDayQuery(date);

    const handleClose = () => {
        setActiveNoteId(null);
        onClose();
    };

    if (!date) {
        return (
            <DrawerShell isOpen={false} onClose={handleClose}>
                {null}
            </DrawerShell>
        );
    }

    const summary = data?.summary;
    const trades = data?.trades ?? [];
    const notes = data?.notes ?? [];
    const activeNote = activeNoteId
        ? notes.find((note) => note.id === activeNoteId) ?? null
        : null;
    const activeMoodMeta = activeNote?.mood ? MOOD_META_MAP[activeNote.mood] : null;

    return (
        <DrawerShell
            isOpen
            onClose={handleClose}
            ariaLabelledBy={titleId}
            backdropClassName="bg-black/60 backdrop-blur-xs"
            panelClassName="max-w-2xl bg-dash-panel border-l border-dash-border h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200"
        >
            {activeNote ? (
                <>
                    <header className="px-5 py-4 border-b border-dash-border flex items-center justify-between gap-3 shrink-0 bg-dash-panel-2/50">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <button
                                type="button"
                                onClick={() => setActiveNoteId(null)}
                                aria-label={`Back to ${formatCalendarDate(date)}`}
                                title={`Back to ${formatCalendarDate(date)}`}
                                className="p-1.5 -ml-1.5 rounded-lg text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer shrink-0"
                            >
                                <svg
                                    className="w-4 h-4"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
                                    />
                                </svg>
                            </button>
                            <span className="text-sm font-semibold text-dash-text truncate">
                                {formatFullDrawerDate(activeNote.tradeDate)}
                            </span>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                            <button
                                type="button"
                                onClick={() => onEditNote(activeNote)}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-green hover:text-emerald-400 transition-colors cursor-pointer"
                            >
                                <svg
                                    className="w-3.5 h-3.5"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M18.375 2.625a2.121 2.121 0 1 1 3 3L7.125 19.875 3 21l1.125-4.125L18.375 2.625z" />
                                    <path d="M15.75 5.25l3 3" />
                                </svg>
                                <span>Edit</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => onDeleteNote(activeNote)}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
                            >
                                <svg
                                    className="w-3.5 h-3.5"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                                    />
                                </svg>
                                <span>Delete</span>
                            </button>
                        </div>
                    </header>

                    <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-5 text-xs">
                        {/* Title & Reflection Card */}
                        <section className="rounded-xl border border-dash-border bg-dash-panel-2/35 p-4 space-y-3">
                            <h3
                                id={titleId}
                                className="text-base font-bold text-dash-text tracking-tight break-words"
                            >
                                {activeNote.title}
                            </h3>

                            <div className="border-t border-dash-border/60 pt-3 space-y-1.5">
                                <div className="text-[10px] font-semibold uppercase tracking-wider text-dash-text-muted">
                                    Trade Thesis &amp; Reflection
                                </div>
                                <p className="text-[13px] text-dash-text/95 leading-relaxed whitespace-pre-line break-words">
                                    {activeNote.content}
                                </p>
                            </div>
                        </section>

                        {/* Mindset & Discipline Rating */}
                        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="rounded-lg border border-dash-border bg-dash-panel-2/40 p-3.5 space-y-1.5">
                                <div className="text-[10px] font-semibold uppercase tracking-wider text-dash-text-muted">
                                    Mindset / Mood
                                </div>
                                {activeMoodMeta ? (
                                    <div>
                                        <span
                                            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${activeMoodMeta.badgeClass}`}
                                        >
                                            <span
                                                className={`w-1.5 h-1.5 rounded-full ${activeMoodMeta.dotClass}`}
                                            />
                                            {activeMoodMeta.label}
                                        </span>
                                    </div>
                                ) : (
                                    <span className="text-xs text-dash-text-muted">Not specified</span>
                                )}
                            </div>

                            <div className="rounded-lg border border-dash-border bg-dash-panel-2/40 p-3.5 space-y-1.5">
                                <div className="text-[10px] font-semibold uppercase tracking-wider text-dash-text-muted">
                                    Discipline Rating
                                </div>
                                {activeNote.rating !== null && activeNote.rating > 0 ? (
                                    <div className="flex items-center gap-2">
                                        <span className="inline-flex items-center gap-0.5 text-amber-400">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <svg
                                                    key={star}
                                                    className={`w-4 h-4 ${
                                                        star <= (activeNote.rating ?? 0)
                                                            ? "fill-amber-400 text-amber-400"
                                                            : "text-dash-text-muted/30"
                                                    }`}
                                                    viewBox="0 0 24 24"
                                                    stroke="currentColor"
                                                    strokeWidth="1.5"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z"
                                                    />
                                                </svg>
                                            ))}
                                        </span>
                                        <span className="text-[11px] font-mono text-dash-text-muted">
                                            {activeNote.rating}/5
                                        </span>
                                    </div>
                                ) : (
                                    <span className="text-xs text-dash-text-muted">Not rated</span>
                                )}
                            </div>
                        </section>

                        {/* Tags */}
                        {activeNote.tags.length > 0 && (
                            <section className="space-y-2">
                                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-dash-text-muted">
                                    Tags ({activeNote.tags.length})
                                </h4>
                                <div className="flex flex-wrap gap-1.5">
                                    {activeNote.tags.map((tag) => (
                                        <span
                                            key={tag.id}
                                            className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-md border"
                                            style={{
                                                backgroundColor: `${tag.color}18`,
                                                borderColor: `${tag.color}40`,
                                                color: tag.color,
                                            }}
                                        >
                                            <span
                                                className="w-1.5 h-1.5 rounded-full"
                                                style={{ backgroundColor: tag.color }}
                                            />
                                            {tag.name}
                                        </span>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Linked Trades Table */}
                        {activeNote.trades.length > 0 && (
                            <section className="space-y-2">
                                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-dash-text-muted">
                                    Linked Trades ({activeNote.trades.length})
                                </h4>
                                <div className="rounded-lg border border-dash-border overflow-x-auto">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead className="bg-dash-panel-2 border-b border-dash-border text-[10px] uppercase tracking-wider text-dash-text-muted">
                                            <tr>
                                                <th className="py-2 px-3">Time</th>
                                                <th className="py-2 px-3">Instrument</th>
                                                <th className="py-2 px-3">Side</th>
                                                <th className="py-2 px-3">Order Type</th>
                                                <th className="py-2 px-3 text-right">Qty / Price</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-dash-border">
                                            {activeNote.trades.map((trade) => {
                                                const timeInfo = formatSplitDateTime(
                                                    trade.executedAt,
                                                    { hour12: false, includeYear: false }
                                                );
                                                return (
                                                    <tr
                                                        key={trade.id}
                                                        className="hover:bg-dash-panel-2/40 transition-colors"
                                                    >
                                                        <td className="py-2 px-3 font-mono text-[11px] text-dash-text-muted whitespace-nowrap">
                                                            {timeInfo.time}
                                                        </td>
                                                        <td className="py-2 px-3 whitespace-nowrap">
                                                            <span className="font-semibold text-dash-text">
                                                                {trade.symbol}
                                                            </span>
                                                            <span className="ml-1.5 text-[10px] px-1 py-0.2 rounded bg-dash-panel-2 border border-dash-border text-dash-text-muted">
                                                                {trade.productType}
                                                            </span>
                                                        </td>
                                                        <td className="py-2 px-3 whitespace-nowrap">
                                                            <SideBadge
                                                                side={trade.side}
                                                                variant="solid-border"
                                                            />
                                                        </td>
                                                        <td className="py-2 px-3 whitespace-nowrap">
                                                            <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-dash-panel-2 border border-dash-border text-dash-text">
                                                                {formatOrderTypeLabel(
                                                                    trade.orderType
                                                                )}
                                                            </span>
                                                        </td>
                                                        <td className="py-2 px-3 text-right font-mono whitespace-nowrap">
                                                            <span className="text-dash-text">
                                                                {trade.quantity}
                                                            </span>
                                                            <span className="text-dash-text-muted">
                                                                {" "}
                                                                @ ₹{trade.price.toFixed(2)}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        )}

                        {/* Timestamps */}
                        <section className="rounded-lg border border-dash-border/70 bg-dash-panel-2/25 px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px] text-dash-text-muted flex-wrap">
                            <span>
                                Created:{" "}
                                <span className="font-mono text-dash-text/80">
                                    {formatDateTimeINR(activeNote.createdAt)}
                                </span>
                            </span>
                            <span>
                                Updated:{" "}
                                <span className="font-mono text-dash-text/80">
                                    {formatDateTimeINR(activeNote.updatedAt)}
                                </span>
                            </span>
                        </section>
                    </div>
                </>
            ) : (
                <>
                    <header className="px-5 py-4 border-b border-dash-border flex items-center justify-between gap-3 shrink-0 bg-dash-panel-2/50">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <button
                                type="button"
                                onClick={handleClose}
                                aria-label="Close day drawer"
                                title="Close"
                                className="p-1.5 -ml-1.5 rounded-lg text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer shrink-0"
                            >
                                <svg
                                    className="w-4 h-4"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
                                    />
                                </svg>
                            </button>
                            <h3 id={titleId} className="text-sm font-semibold text-dash-text truncate">
                                {formatFullDrawerDate(date)}
                            </h3>
                        </div>

                        <button
                            type="button"
                            onClick={() => onCreateNote(date)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-green hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                        >
                            <svg
                                className="w-4 h-4"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                <path d="M14 2v6h6" />
                                <path d="M12 18v-6" />
                                <path d="M9 15h6" />
                            </svg>
                            <span>Add Note</span>
                        </button>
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
                                <div className="space-y-2.5">
                                    {notes.map((note) => (
                                        <JournalNoteCard
                                            key={note.id}
                                            note={note}
                                            onView={(selected) => setActiveNoteId(selected.id)}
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
                                                <th className="py-2.5 px-3">Order Type</th>
                                                <th className="py-2.5 px-3 text-right">Qty / Price</th>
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
                                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                                            <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-dash-panel-2 border border-dash-border text-dash-text">
                                                                {formatOrderTypeLabel(
                                                                    trade.orderType
                                                                )}
                                                            </span>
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

                </>
            )}
        </DrawerShell>
    );
};
