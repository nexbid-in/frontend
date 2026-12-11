import type { FC } from "react";
import { ModalCloseButton, ModalShell, SideBadge } from "@/components/ui";
import { formatCalendarDate, formatDateTimeINR } from "@/utils";
import type { JournalNote } from "../../types/journal";
import { MOOD_META_MAP, formatOrderTypeLabel } from "./journalConstants";

interface JournalNoteDetailModalProps {
    note: JournalNote | null;
    onClose: () => void;
    onEdit: (note: JournalNote) => void;
    onDelete: (note: JournalNote) => void;
}

/**
 * Full-detail modal for reading a journal note's complete reflection, mood, rating, tags, and linked trades.
 */
export const JournalNoteDetailModal: FC<JournalNoteDetailModalProps> = ({
    note,
    onClose,
    onEdit,
    onDelete,
}) => {
    if (!note) return null;

    const moodMeta = note.mood ? MOOD_META_MAP[note.mood] : null;

    return (
        <ModalShell
            isOpen={true}
            onClose={onClose}
            ariaLabelledBy="journal-note-detail-title"
            panelClassName="max-w-xl bg-dash-panel border border-dash-border rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh] animate-in fade-in zoom-in-95 duration-150"
        >
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-dash-border bg-dash-panel-2/40 shrink-0">
                <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-dash-panel border border-dash-border text-dash-text-muted">
                            {formatCalendarDate(note.tradeDate)}
                        </span>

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
                                        className={`w-3.5 h-3.5 ${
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

                    <h2
                        id="journal-note-detail-title"
                        className="text-base font-bold text-dash-text tracking-tight break-words"
                    >
                        {note.title}
                    </h2>
                </div>

                <ModalCloseButton onClick={onClose} ariaLabel="Close note details" />
            </div>

            <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar text-xs">
                <div className="rounded-lg border border-dash-border bg-dash-panel-2/30 p-4">
                    <p className="text-xs text-dash-text leading-relaxed whitespace-pre-line break-words">
                        {note.content}
                    </p>
                </div>

                {note.tags.length > 0 && (
                    <div className="space-y-2">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-dash-text-muted">
                            Tags
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {note.tags.map((tag) => (
                                <span
                                    key={tag.id}
                                    className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded border"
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
                    </div>
                )}

                {note.trades.length > 0 && (
                    <div className="space-y-2">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-dash-text-muted">
                            Linked Trades ({note.trades.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {note.trades.map((trade) => (
                                <span
                                    key={trade.id}
                                    className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded bg-dash-panel-2 border border-dash-border text-dash-text"
                                >
                                    <span className="font-semibold">{trade.symbol}</span>
                                    <SideBadge side={trade.side} variant="subtle" />
                                    <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-dash-panel border border-dash-border text-dash-text-muted">
                                        {formatOrderTypeLabel(trade.orderType)}
                                    </span>
                                    <span className="text-dash-text-muted font-mono">
                                        {trade.quantity} @ ₹{trade.price.toFixed(2)}
                                    </span>
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                <div className="pt-2 border-t border-dash-border/70 flex items-center justify-between text-[11px] text-dash-text-muted font-mono">
                    <span>Created: {formatDateTimeINR(note.createdAt)}</span>
                    <span>Updated: {formatDateTimeINR(note.updatedAt)}</span>
                </div>
            </div>

            <div className="px-5 py-3.5 border-t border-dash-border bg-dash-panel-2/40 flex items-center justify-between gap-2.5 shrink-0">
                <button
                    type="button"
                    onClick={() => {
                        onClose();
                        onDelete(note);
                    }}
                    className="px-3.5 py-1.5 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                    Delete
                </button>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-1.5 rounded-md border border-dash-border bg-dash-panel text-xs font-medium text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
                    >
                        Close
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            onEdit(note);
                        }}
                        className="px-4 py-1.5 rounded-md bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                        Edit Note
                    </button>
                </div>
            </div>
        </ModalShell>
    );
};
