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
        <div className="flex flex-col h-[calc(100vh-10.5rem)] min-h-[460px] space-y-3 animate-in fade-in duration-150">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h1 className="text-xl md:text-2xl font-bold text-dash-text tracking-tight">
                    Journal
                </h1>

                <div className="flex items-center gap-5 self-start sm:self-auto">
                    <button
                        type="button"
                        onClick={() => openCreateNote(selectedDrawerDate ?? undefined)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-green hover:text-emerald-400 transition-colors cursor-pointer"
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
                    <button
                        type="button"
                        onClick={() => setIsTagsModalOpen(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-dash-text-muted hover:text-dash-text transition-colors cursor-pointer"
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
                            <path d="M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z" />
                            <path d="M6 6h.008v.008H6V6Z" />
                        </svg>
                        <span>Manage Tags</span>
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
                onEditNote={openEditNote}
                onDeleteNote={setDeletingNote}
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
