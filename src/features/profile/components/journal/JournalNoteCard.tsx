import type { FC } from "react";
import { SideBadge } from "@/components/ui";
import { formatCalendarDate, formatCurrencyINR } from "@/utils";
import type { JournalNote } from "../../types/journal";
import { MOOD_META_MAP } from "./journalConstants";

interface JournalNoteCardProps {
    note: JournalNote;
    showDate?: boolean;
    onEdit: (note: JournalNote) => void;
    onDelete: (note: JournalNote) => void;
    onSelectDate?: (date: string) => void;
}

/**
 * Renders a journal note card with mood badge, star rating, tags, and linked trade chips.
 */
export const JournalNoteCard: FC<JournalNoteCardProps> = ({
    note,
    showDate = true,
    onEdit,
    onDelete,
    onSelectDate,
}) => {
    const moodMeta = note.mood ? MOOD_META_MAP[note.mood] : null;

    return (
        <article className="rounded-lg border border-dash-border bg-dash-panel-2/50 p-4 space-y-3 hover:border-dash-border-hover transition-colors">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                        {showDate && (
                            <button
                                type="button"
                                onClick={() => onSelectDate?.(note.tradeDate)}
                                disabled={!onSelectDate}
                                className={`text-[11px] font-mono px-2 py-0.5 rounded bg-dash-panel border border-dash-border text-dash-text-muted ${
                                    onSelectDate
                                        ? "hover:text-primary-green hover:border-primary-green/40 cursor-pointer"
                                        : ""
                                }`}
                            >
                                {formatCalendarDate(note.tradeDate)}
                            </button>
                        )}
                        {moodMeta && (
                            <span
                                className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${moodMeta.badgeClass}`}
                            >
                                <span className={`w-1.5 h-1.5 rounded-full ${moodMeta.dotClass}`} />
                                {moodMeta.label}
                            </span>
                        )}
                        {note.rating !== null && note.rating > 0 && (
                            <span
                                className="inline-flex items-center gap-0.5 text-amber-400"
                                title={`Self-rating: ${note.rating}/5`}
                            >
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <svg
                                        key={star}
                                        className={`w-3 h-3 ${
                                            star <= (note.rating ?? 0)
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
                        )}
                    </div>

                    <h4 className="text-sm font-semibold text-dash-text tracking-tight break-words">
                        {note.title}
                    </h4>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                    <button
                        type="button"
                        onClick={() => onEdit(note)}
                        className="p-1.5 rounded text-dash-text-muted hover:text-dash-text hover:bg-dash-panel transition-colors cursor-pointer"
                        title="Edit note"
                        aria-label="Edit note"
                    >
                        <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="2"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Z"
                            />
                        </svg>
                    </button>
                    <button
                        type="button"
                        onClick={() => onDelete(note)}
                        className="p-1.5 rounded text-dash-text-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="Delete note"
                        aria-label="Delete note"
                    >
                        <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="2"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                            />
                        </svg>
                    </button>
                </div>
            </div>

            <p className="text-xs text-dash-text-muted leading-relaxed whitespace-pre-line break-words">
                {note.content}
            </p>

            {(note.tags.length > 0 || note.trades.length > 0) && (
                <div className="pt-2 border-t border-dash-border/70 flex flex-col gap-2">
                    {note.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                            {note.tags.map((tag) => (
                                <span
                                    key={tag.id}
                                    className="inline-flex items-center gap-1.5 text-[10px] font-medium px-2 py-0.5 rounded border"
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
                    )}

                    {note.trades.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                            {note.trades.map((trade) => {
                                const pnlPositive = trade.netPnL >= 0;
                                return (
                                    <span
                                        key={trade.id}
                                        className="inline-flex items-center gap-1.5 text-[10px] px-2 py-0.5 rounded bg-dash-panel border border-dash-border text-dash-text"
                                    >
                                        <span className="font-semibold">{trade.symbol}</span>
                                        <SideBadge side={trade.side} variant="subtle" />
                                        <span className="text-dash-text-muted font-mono">
                                            {trade.quantity}
                                        </span>
                                        {trade.netPnL !== 0 && (
                                            <span
                                                className={`font-mono font-semibold ${
                                                    pnlPositive
                                                        ? "text-emerald-400"
                                                        : "text-rose-400"
                                                }`}
                                            >
                                                {formatCurrencyINR(trade.netPnL, true)}
                                            </span>
                                        )}
                                    </span>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </article>
    );
};
