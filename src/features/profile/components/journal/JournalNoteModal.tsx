import { useState, type FC, type FormEvent } from "react";
import { ModalCloseButton, ModalShell, SideBadge, Spinner } from "@/components/ui";
import { formatCurrencyINR, formatSplitDateTime } from "@/utils";
import {
    useCreateJournalNoteMutation,
    useJournalDayQuery,
    useJournalTagsQuery,
    useUpdateJournalNoteMutation,
} from "../../hooks/useJournal";
import type { JournalMood, JournalNote } from "../../types/journal";
import { JOURNAL_MOODS, getTodayIstDateStr } from "./journalConstants";

interface JournalNoteModalProps {
    isOpen: boolean;
    note?: JournalNote | null;
    initialDate?: string;
    initialTradeIds?: string[];
    onOpenTagsManager: () => void;
    onClose: () => void;
}

export const JournalNoteModal: FC<JournalNoteModalProps> = ({
    isOpen,
    note,
    initialDate,
    initialTradeIds,
    onOpenTagsManager,
    onClose,
}) => {
    const isEditMode = Boolean(note);
    const todayIst = getTodayIstDateStr();

    const [tradeDate, setTradeDate] = useState(
        note?.tradeDate ?? initialDate ?? todayIst
    );
    const [title, setTitle] = useState(note?.title ?? "");
    const [content, setContent] = useState(note?.content ?? "");
    const [mood, setMood] = useState<JournalMood | null>(note?.mood ?? null);
    const [rating, setRating] = useState<number | null>(note?.rating ?? null);
    const [selectedTagIds, setSelectedTagIds] = useState<string[]>(
        note?.tags.map((t) => t.id) ?? []
    );
    const [selectedTradeIds, setSelectedTradeIds] = useState<string[]>(
        note?.trades.map((t) => t.id) ?? initialTradeIds ?? []
    );
    const [formError, setFormError] = useState<string | null>(null);

    const { data: tags = [] } = useJournalTagsQuery();
    const { data: dayDetail, isLoading: isDayLoading } = useJournalDayQuery(
        isOpen && tradeDate ? tradeDate : null
    );

    const createMutation = useCreateJournalNoteMutation();
    const updateMutation = useUpdateJournalNoteMutation();
    const isSaving = createMutation.isPending || updateMutation.isPending;

    const handleDateChange = (nextDate: string) => {
        setTradeDate(nextDate);
        // Clear linked trade selections when moving to a different day so stale trade IDs aren't submitted
        if (nextDate !== tradeDate) {
            setSelectedTradeIds([]);
        }
    };

    const toggleTag = (tagId: string) => {
        setSelectedTagIds((prev) =>
            prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
        );
    };

    const toggleTrade = (tradeId: string) => {
        setSelectedTradeIds((prev) =>
            prev.includes(tradeId) ? prev.filter((id) => id !== tradeId) : [...prev, tradeId]
        );
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setFormError(null);

        const trimmedTitle = title.trim();
        const trimmedContent = content.trim();

        if (!tradeDate) {
            setFormError("Please choose a trade date.");
            return;
        }
        if (!trimmedTitle) {
            setFormError("Please enter a short title for this entry.");
            return;
        }
        if (!trimmedContent) {
            setFormError("Please write your trading notes or reflection.");
            return;
        }

        try {
            if (isEditMode && note) {
                await updateMutation.mutateAsync({
                    id: note.id,
                    data: {
                        tradeDate,
                        title: trimmedTitle,
                        content: trimmedContent,
                        mood,
                        rating,
                        tagIds: selectedTagIds,
                        tradeIds: selectedTradeIds,
                    },
                });
            } else {
                await createMutation.mutateAsync({
                    tradeDate,
                    title: trimmedTitle,
                    content: trimmedContent,
                    mood,
                    rating,
                    tagIds: selectedTagIds,
                    tradeIds: selectedTradeIds,
                });
            }
            onClose();
        } catch {
            // Toast feedback handled by mutation hooks
        }
    };

    const availableTrades = dayDetail?.trades ?? [];

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={() => !isSaving && onClose()}
            ariaLabelledBy="journal-note-modal-title"
            closeOnBackdropClick={!isSaving}
            closeOnEscape={!isSaving}
            panelClassName="max-w-2xl bg-dash-panel border border-dash-border rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150"
        >
            <div className="flex items-center justify-between px-5 py-4 border-b border-dash-border shrink-0 bg-dash-panel-2/40">
                <div>
                    <h2
                        id="journal-note-modal-title"
                        className="text-base font-bold text-dash-text tracking-tight"
                    >
                        {isEditMode ? "Edit Journal Note" : "New Journal Entry"}
                    </h2>
                    <p className="text-xs text-dash-text-muted mt-0.5">
                        Document your setup, execution discipline, emotions, and lessons learned
                    </p>
                </div>
                <ModalCloseButton
                    onClick={onClose}
                    disabled={isSaving}
                    ariaLabel="Close note editor"
                />
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar text-xs">
                    {formError && (
                        <div className="p-3 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 font-medium">
                            {formError}
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-medium text-dash-text-muted block">
                                Trade Date
                            </label>
                            <input
                                type="date"
                                value={tradeDate}
                                max={todayIst}
                                onChange={(e) => handleDateChange(e.target.value)}
                                className="w-full h-9 rounded bg-dash-panel-2 border border-dash-border focus:border-primary-green px-3 text-xs text-dash-text font-mono focus:outline-none"
                            />
                        </div>

                        <div className="sm:col-span-2 space-y-1.5">
                            <label className="text-[11px] font-medium text-dash-text-muted block">
                                Entry Title
                            </label>
                            <input
                                type="text"
                                value={title}
                                maxLength={120}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g., Clean ORB breakout on RELIANCE"
                                className="w-full h-9 rounded bg-dash-panel-2 border border-dash-border focus:border-primary-green px-3 text-xs text-dash-text placeholder-dash-text-muted/60 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-medium text-dash-text-muted block">
                                Mindset / Mood
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                                {JOURNAL_MOODS.map((item) => {
                                    const active = mood === item.value;
                                    return (
                                        <button
                                            key={item.value}
                                            type="button"
                                            onClick={() => setMood(active ? null : item.value)}
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer ${
                                                active
                                                    ? item.badgeClass
                                                    : "bg-dash-panel-2 border-dash-border text-dash-text-muted hover:text-dash-text"
                                            }`}
                                        >
                                            <span
                                                className={`w-1.5 h-1.5 rounded-full ${item.dotClass}`}
                                            />
                                            {item.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-medium text-dash-text-muted block">
                                Discipline Rating ({rating ?? 0}/5)
                            </label>
                            <div className="flex items-center gap-1.5 h-9 px-3 rounded bg-dash-panel-2 border border-dash-border w-fit">
                                {[1, 2, 3, 4, 5].map((star) => {
                                    const filled = (rating ?? 0) >= star;
                                    return (
                                        <button
                                            key={star}
                                            type="button"
                                            onClick={() => setRating(rating === star ? null : star)}
                                            className="p-0.5 cursor-pointer transition-transform hover:scale-110"
                                            aria-label={`Rate ${star} stars`}
                                        >
                                            <svg
                                                className={`w-4 h-4 ${
                                                    filled
                                                        ? "fill-amber-400 text-amber-400"
                                                        : "text-dash-text-muted/40 hover:text-amber-300"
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
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[11px] font-medium text-dash-text-muted block">
                            Trade Thesis &amp; Post-Trade Reflection
                        </label>
                        <textarea
                            rows={4}
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="What worked? What mistakes occurred? Did you follow position sizing and stop-loss rules?"
                            className="w-full rounded bg-dash-panel-2 border border-dash-border focus:border-primary-green p-3 text-xs text-dash-text placeholder-dash-text-muted/60 focus:outline-none resize-y min-h-[100px]"
                        />
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="text-[11px] font-medium text-dash-text-muted">
                                Tags (Strategies &amp; Mistakes)
                            </label>
                            <button
                                type="button"
                                onClick={onOpenTagsManager}
                                className="text-[11px] font-medium text-primary-green hover:underline cursor-pointer"
                            >
                                + Manage Tags
                            </button>
                        </div>

                        {tags.length === 0 ? (
                            <p className="text-[11px] text-dash-text-muted">
                                No tags found yet.
                            </p>
                        ) : (
                            <div className="flex flex-wrap gap-1.5">
                                {tags.map((tag) => {
                                    const selected = selectedTagIds.includes(tag.id);
                                    return (
                                        <button
                                            key={tag.id}
                                            type="button"
                                            onClick={() => toggleTag(tag.id)}
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium border transition-all cursor-pointer ${
                                                selected
                                                    ? "ring-1 ring-white/20"
                                                    : "bg-dash-panel-2 border-dash-border text-dash-text-muted hover:text-dash-text opacity-75 hover:opacity-100"
                                            }`}
                                            style={
                                                selected
                                                    ? {
                                                          backgroundColor: `${tag.color}22`,
                                                          borderColor: tag.color,
                                                          color: tag.color,
                                                      }
                                                    : undefined
                                            }
                                        >
                                            <span
                                                className="w-2 h-2 rounded-full shrink-0"
                                                style={{ backgroundColor: tag.color }}
                                            />
                                            <span>{tag.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="text-[11px] font-medium text-dash-text-muted">
                                Link Executed Trades on {tradeDate}
                            </label>
                            {selectedTradeIds.length > 0 && (
                                <span className="text-[10px] font-semibold text-primary-green">
                                    {selectedTradeIds.length} linked
                                </span>
                            )}
                        </div>

                        {isDayLoading ? (
                            <div className="p-3 rounded border border-dash-border bg-dash-panel-2/40 flex items-center gap-2 text-dash-text-muted">
                                <Spinner size="sm" className="text-primary-green" />
                                <span>Loading trades for {tradeDate}...</span>
                            </div>
                        ) : availableTrades.length === 0 ? (
                            <div className="p-3 rounded border border-dash-border bg-dash-panel-2/30 text-[11px] text-dash-text-muted">
                                No trades recorded on {tradeDate}. You can still save a general session note.
                            </div>
                        ) : (
                            <div className="max-h-40 overflow-y-auto custom-scrollbar rounded-lg border border-dash-border divide-y divide-dash-border bg-dash-panel-2/30">
                                {availableTrades.map((trade) => {
                                    const checked = selectedTradeIds.includes(trade.id);
                                    const timeInfo = formatSplitDateTime(trade.executedAt, {
                                        hour12: false,
                                        includeYear: false,
                                    });
                                    return (
                                        <label
                                            key={trade.id}
                                            className={`flex items-center justify-between gap-3 px-3 py-2 cursor-pointer transition-colors ${
                                                checked
                                                    ? "bg-primary-green/10"
                                                    : "hover:bg-dash-panel-2/60"
                                            }`}
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() => toggleTrade(trade.id)}
                                                    className="accent-primary-green rounded cursor-pointer"
                                                />
                                                <span className="font-mono text-[10px] text-dash-text-muted">
                                                    {timeInfo.time}
                                                </span>
                                                <span className="font-semibold text-dash-text">
                                                    {trade.symbol}
                                                </span>
                                                <SideBadge side={trade.side} variant="subtle" />
                                                <span className="font-mono text-dash-text-muted">
                                                    {trade.quantity} @ ₹{trade.price.toFixed(2)}
                                                </span>
                                            </div>
                                            <span
                                                className={`font-mono font-semibold shrink-0 ${
                                                    trade.netPnL > 0
                                                        ? "text-emerald-400"
                                                        : trade.netPnL < 0
                                                        ? "text-rose-400"
                                                        : "text-dash-text-muted"
                                                }`}
                                            >
                                                {trade.netPnL === 0
                                                    ? "—"
                                                    : formatCurrencyINR(trade.netPnL, true)}
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                <div className="px-5 py-3.5 border-t border-dash-border bg-dash-panel-2/40 flex items-center justify-end gap-2.5 shrink-0">
                    <button
                        type="button"
                        disabled={isSaving}
                        onClick={onClose}
                        className="px-4 py-1.5 rounded-md border border-dash-border bg-dash-panel text-xs font-medium text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isSaving}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                        {isSaving && <Spinner size="sm" className="text-white" />}
                        <span>{isSaving ? "Saving..." : isEditMode ? "Update Note" : "Save Note"}</span>
                    </button>
                </div>
            </form>
        </ModalShell>
    );
};
