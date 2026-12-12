import type { FC } from "react";
import { formatDateTimeINR } from "@/utils";
import type { JournalNote } from "../../types/journal";

interface JournalNoteCardProps {
    note: JournalNote;
    onView: (note: JournalNote) => void;
    onEdit: (note: JournalNote) => void;
    onDelete: (note: JournalNote) => void;
}

/**
 * Compact clickable note preview showing only title and truncated description.
 */
export const JournalNoteCard: FC<JournalNoteCardProps> = ({
    note,
    onView,
    onEdit,
    onDelete,
}) => {
    return (
        <article
            role="button"
            tabIndex={0}
            onClick={() => onView(note)}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onView(note);
                }
            }}
            className="rounded-lg border border-dash-border bg-dash-panel-2/50 p-3.5 hover:border-primary-green/50 hover:bg-dash-panel-2/80 transition-colors cursor-pointer group"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                    <div
                        className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                    >
                        <svg
                            className="w-[18px] h-[18px]"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M8 3.5v2" />
                            <path d="M16 3.5v2" />
                            <path d="M15.5 20H7a2.5 2.5 0 0 1-2.5-2.5V7A2.5 2.5 0 0 1 7 4.5h10A2.5 2.5 0 0 1 19.5 7v8.5a1 1 0 0 1-.29.71l-3 3a1 1 0 0 1-.71.29Z" />
                            <path d="M15 20v-3.5a1 1 0 0 1 1-1h3.5" />
                            <path d="M8.5 10.5h7" />
                            <path d="M8.5 14h4.5" />
                        </svg>
                    </div>

                    <div className="min-w-0 space-y-1">
                        <h4 className="text-sm font-semibold text-dash-text group-hover:text-primary-green transition-colors truncate">
                            {note.title}
                        </h4>
                        <p className="text-xs text-dash-text-muted leading-relaxed line-clamp-2 break-words">
                            {note.content}
                        </p>
                    </div>
                </div>

                <div className="shrink-0 flex items-center" onClick={(e) => e.stopPropagation()}>
                    <span className="text-[11px] font-mono text-dash-text-muted group-hover:hidden group-focus-within:hidden">
                        {formatDateTimeINR(note.createdAt)}
                    </span>

                    <div className="hidden group-hover:flex group-focus-within:flex items-center gap-1">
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
            </div>
        </article>
    );
};
