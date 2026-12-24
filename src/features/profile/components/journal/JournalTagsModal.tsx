import { useState, type FC, type FormEvent } from "react";
import { ModalCloseButton, ModalShell, Spinner } from "@/components/ui";
import {
    useCreateJournalTagMutation,
    useDeleteJournalTagMutation,
    useJournalTagsQuery,
} from "../../hooks/useJournal";
import type { JournalTagCategory } from "../../types/journal";
import { TAG_CATEGORIES, TAG_COLOR_PRESETS } from "./journalConstants";

interface JournalTagsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

/**
 * Zerodha Console-inspired tag library manager for Strategy, Mistake, and General tags.
 */
export const JournalTagsModal: FC<JournalTagsModalProps> = ({ isOpen, onClose }) => {
    const [name, setName] = useState("");
    const [category, setCategory] = useState<JournalTagCategory>("STRATEGY");
    const [color, setColor] = useState<string>(TAG_COLOR_PRESETS[0]);
    const [formError, setFormError] = useState<string | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

    const { data: tags = [], isLoading } = useJournalTagsQuery();
    const createTagMutation = useCreateJournalTagMutation();
    const deleteTagMutation = useDeleteJournalTagMutation();

    const handleCreateTag = async (e: FormEvent) => {
        e.preventDefault();
        setFormError(null);

        const trimmed = name.trim();
        if (!trimmed) {
            setFormError("Please enter a tag name.");
            return;
        }
        if (!HEX_COLOR_REGEX.test(color)) {
            setFormError("Please enter a valid hex color like #10B981.");
            return;
        }

        try {
            await createTagMutation.mutateAsync({
                name: trimmed,
                category,
                color: color.toUpperCase(),
            });
            setName("");
        } catch {
            // Toast feedback handled by mutation hook
        }
    };

    const handleDeleteTag = async (id: string) => {
        try {
            await deleteTagMutation.mutateAsync(id);
            setConfirmDeleteId(null);
        } catch {
            // Toast feedback handled by mutation hook
        }
    };

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            ariaLabelledBy="journal-tags-modal-title"
            panelClassName="max-w-lg bg-dash-panel border border-dash-border rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh] animate-in fade-in zoom-in-95 duration-150"
        >
            <div className="flex items-center justify-between px-5 py-4 border-b border-dash-border bg-dash-panel-2/40 shrink-0">
                <div>
                    <h2
                        id="journal-tags-modal-title"
                        className="text-base font-bold text-dash-text tracking-tight"
                    >
                        Manage Journal Tags
                    </h2>
                    <p className="text-xs text-dash-text-muted mt-0.5">
                        Organize setups, behavioral mistakes, and recurring patterns
                    </p>
                </div>
                <ModalCloseButton onClick={onClose} ariaLabel="Close tags manager" />
            </div>

            <div className="p-5 space-y-5 overflow-y-auto custom-scrollbar text-xs">
                <form
                    onSubmit={(e) => void handleCreateTag(e)}
                    className="rounded-lg border border-dash-border bg-dash-panel-2/40 p-4 space-y-3"
                >
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-dash-text-muted">
                        Create New Tag
                    </div>

                    {formError && (
                        <p className="text-xs text-rose-400 font-medium">{formError}</p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label className="text-[11px] text-dash-text-muted block">Name</label>
                            <input
                                type="text"
                                value={name}
                                maxLength={40}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g., VWAP Pullback"
                                className="w-full h-9 rounded bg-dash-panel border border-dash-border focus:border-primary-green px-3 text-xs text-dash-text placeholder-dash-text-muted/60 focus:outline-none"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] text-dash-text-muted block">
                                Category
                            </label>
                            <div className="grid grid-cols-3 gap-1.5">
                                {TAG_CATEGORIES.map((cat) => {
                                    const active = category === cat.value;
                                    return (
                                        <button
                                            key={cat.value}
                                            type="button"
                                            onClick={() => setCategory(cat.value)}
                                            className={`h-9 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                                                active
                                                    ? cat.pillClass
                                                    : "bg-dash-panel border-dash-border text-dash-text-muted hover:text-dash-text"
                                            }`}
                                        >
                                            {cat.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] text-dash-text-muted">Color:</span>
                            <div className="flex items-center gap-1.5">
                                {TAG_COLOR_PRESETS.map((preset) => (
                                    <button
                                        key={preset}
                                        type="button"
                                        onClick={() => setColor(preset)}
                                        className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${
                                            color.toUpperCase() === preset
                                                ? "ring-2 ring-white ring-offset-2 ring-offset-dash-panel scale-110"
                                                : "hover:scale-105"
                                        }`}
                                        style={{ backgroundColor: preset }}
                                        aria-label={`Select color ${preset}`}
                                    />
                                ))}
                            </div>
                            <input
                                type="text"
                                value={color}
                                maxLength={7}
                                onChange={(e) => setColor(e.target.value)}
                                className="w-20 h-7 px-2 rounded bg-dash-panel border border-dash-border font-mono text-[11px] text-dash-text uppercase focus:outline-none focus:border-primary-green"
                                aria-label="Hex color"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={createTagMutation.isPending}
                            className="inline-flex items-center gap-1.5 px-3.5 h-8 rounded bg-primary-green hover:bg-primary-green-hover text-white font-semibold transition-colors cursor-pointer disabled:opacity-50"
                        >
                            {createTagMutation.isPending && <Spinner size="sm" className="text-white" />}
                            <span>Add Tag</span>
                        </button>
                    </div>
                </form>

                {isLoading ? (
                    <div className="py-8 flex items-center justify-center gap-2 text-dash-text-muted">
                        <Spinner size="md" className="text-primary-green" />
                        <span>Loading tags...</span>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {TAG_CATEGORIES.map((cat) => {
                            const categoryTags = tags.filter((t) => t.category === cat.value);
                            return (
                                <div key={cat.value} className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-semibold uppercase tracking-wider text-dash-text-muted">
                                            {cat.label} ({categoryTags.length})
                                        </span>
                                    </div>

                                    {categoryTags.length === 0 ? (
                                        <p className="text-[11px] text-dash-text-muted/70 italic">
                                            No {cat.label.toLowerCase()} tags yet.
                                        </p>
                                    ) : (
                                        <div className="space-y-1.5">
                                            {categoryTags.map((tag) => {
                                                const isConfirming = confirmDeleteId === tag.id;
                                                return (
                                                    <div
                                                        key={tag.id}
                                                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-dash-border bg-dash-panel-2/40"
                                                    >
                                                        <div className="flex items-center gap-2 min-w-0">
                                                            <span
                                                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                                                style={{
                                                                    backgroundColor: tag.color,
                                                                }}
                                                            />
                                                            <span className="font-medium text-dash-text truncate">
                                                                {tag.name}
                                                            </span>
                                                        </div>

                                                        {isConfirming ? (
                                                            <div className="flex items-center gap-1.5 shrink-0">
                                                                <button
                                                                    type="button"
                                                                    disabled={
                                                                        deleteTagMutation.isPending
                                                                    }
                                                                    onClick={() =>
                                                                        void handleDeleteTag(tag.id)
                                                                    }
                                                                    className="px-2 py-0.5 rounded bg-rose-500 text-white text-[10px] font-semibold cursor-pointer disabled:opacity-50"
                                                                >
                                                                    Confirm
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setConfirmDeleteId(null)
                                                                    }
                                                                    className="px-2 py-0.5 rounded border border-dash-border text-[10px] text-dash-text-muted hover:text-dash-text cursor-pointer"
                                                                >
                                                                    Cancel
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setConfirmDeleteId(tag.id)
                                                                }
                                                                className="text-[11px] text-dash-text-muted hover:text-rose-400 transition-colors cursor-pointer shrink-0"
                                                            >
                                                                Remove
                                                            </button>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="px-5 py-3.5 border-t border-dash-border bg-dash-panel-2/30 flex justify-end shrink-0">
                <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-1.5 rounded-md border border-dash-border bg-dash-panel text-xs font-medium text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
                >
                    Done
                </button>
            </div>
        </ModalShell>
    );
};
