import { useMemo, useState } from "react";
import { ConfirmModal } from "@/components/ui";
import {
    useDeleteJournalNoteMutation,
    useJournalCalendarQuery,
    useJournalTagsQuery,
} from "../hooks/useJournal";
import type { JournalNote } from "../types/journal";
import {
    JournalCalendarView,
    JournalDayDetailDrawer,
    JournalNoteDetailModal,
    JournalNoteModal,
    JournalTagsModal,
    getMonthBounds,
    getTodayIstDateStr,
} from "../components/journal";

interface NoteEditorState {
    isOpen: boolean;
    note?: JournalNote | null;
    initialDate?: string;
    initialTradeIds?: string[];
}

export function JournalPage() {
    const [initialYear, initialMonth] = useMemo(() => {
        const [y, m] = getTodayIstDateStr().split("-").map(Number);
        return [y, m - 1] as const;
    }, []);

    const [monthState, setMonthState] = useState<{ year: number; monthIndex: number }>({
        year: initialYear,
        monthIndex: initialMonth,
    });
    const [selectedDrawerDate, setSelectedDrawerDate] = useState<string | null>(null);
    const [viewingNote, setViewingNote] = useState<JournalNote | null>(null);
    const [noteEditor, setNoteEditor] = useState<NoteEditorState>({ isOpen: false });
    const [isTagsModalOpen, setIsTagsModalOpen] = useState(false);
    const [deletingNote, setDeletingNote] = useState<JournalNote | null>(null);

    const calendarBounds = useMemo(
        () => getMonthBounds(monthState.year, monthState.monthIndex),
        [monthState.year, monthState.monthIndex]
    );

    const { data: calendarData, isFetching: isCalendarFetching } =
        useJournalCalendarQuery(calendarBounds);
    // Prefetch tags once so starter tags seed automatically and stay ready for Note Editor
    useJournalTagsQuery();

    const deleteNoteMutation = useDeleteJournalNoteMutation();

    const openCreateNote = (date?: string, initialTradeIds?: string[]) => {
        setNoteEditor({
            isOpen: true,
            note: null,
            initialDate: date ?? getTodayIstDateStr(),
            initialTradeIds,
        });
    };

    const openEditNote = (note: JournalNote) => {
        setNoteEditor({
            isOpen: true,
            note,
        });
    };

    const handleConfirmDeleteNote = async () => {
        if (!deletingNote || deleteNoteMutation.isPending) return;
        try {
            await deleteNoteMutation.mutateAsync(deletingNote.id);
            setDeletingNote(null);
        } catch {
            // Toast feedback handled by mutation hook
        }
    };

    const editorKey = `${noteEditor.note?.id ?? "new"}-${noteEditor.initialDate ?? ""}-${(
        noteEditor.initialTradeIds ?? []
    ).join(",")}`;

    return (
        <div className="flex flex-col space-y-5 pb-10 animate-in fade-in duration-150">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h1 className="text-xl md:text-2xl font-bold text-dash-text tracking-tight">
                    Journal
                </h1>

                <div className="flex items-center gap-2.5 self-start sm:self-auto">
                    <button
                        type="button"
                        onClick={() => setIsTagsModalOpen(true)}
                        className="px-3.5 py-2 rounded-md border border-dash-border bg-dash-panel-2 hover:border-dash-border-hover text-xs font-medium text-dash-text transition-colors cursor-pointer"
                    >
                        Manage Tags
                    </button>
                    <button
                        type="button"
                        onClick={() => openCreateNote(selectedDrawerDate ?? undefined)}
                        className="px-3.5 py-2 rounded-md bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors cursor-pointer shadow-sm"
                    >
                        + New Note
                    </button>
                </div>
            </div>

            <JournalCalendarView
                year={monthState.year}
                monthIndex={monthState.monthIndex}
                selectedDate={selectedDrawerDate}
                calendarData={calendarData}
                isLoading={isCalendarFetching}
                onChangeMonth={(year, monthIndex) => setMonthState({ year, monthIndex })}
                onSelectDate={setSelectedDrawerDate}
                onResetToCurrentMonth={() =>
                    setMonthState({ year: initialYear, monthIndex: initialMonth })
                }
            />

            <JournalDayDetailDrawer
                date={selectedDrawerDate}
                onClose={() => setSelectedDrawerDate(null)}
                onCreateNote={(date, tradeIds) => openCreateNote(date, tradeIds)}
                onViewNote={setViewingNote}
                onEditNote={openEditNote}
                onDeleteNote={setDeletingNote}
            />

            <JournalNoteDetailModal
                note={viewingNote}
                onClose={() => setViewingNote(null)}
                onEdit={openEditNote}
                onDelete={setDeletingNote}
            />

            {noteEditor.isOpen && (
                <JournalNoteModal
                    key={editorKey}
                    isOpen={noteEditor.isOpen}
                    note={noteEditor.note}
                    initialDate={noteEditor.initialDate}
                    initialTradeIds={noteEditor.initialTradeIds}
                    onOpenTagsManager={() => setIsTagsModalOpen(true)}
                    onClose={() => setNoteEditor({ isOpen: false })}
                />
            )}

            {isTagsModalOpen && (
                <JournalTagsModal
                    isOpen={isTagsModalOpen}
                    onClose={() => setIsTagsModalOpen(false)}
                />
            )}

            <ConfirmModal
                isOpen={deletingNote !== null}
                title="Delete Journal Note"
                message={
                    <div className="space-y-1">
                        <p className="font-semibold text-dash-text">
                            Do you really want to delete this note?
                        </p>
                        <p className="text-xs text-dash-text-muted">
                            This action cannot be undone.
                        </p>
                    </div>
                }
                confirmText={deleteNoteMutation.isPending ? "Deleting..." : "Delete"}
                confirmButtonVariant="danger"
                onConfirm={() => void handleConfirmDeleteNote()}
                onCancel={() => {
                    if (!deleteNoteMutation.isPending) {
                        setDeletingNote(null);
                    }
                }}
            />
        </div>
    );
}
