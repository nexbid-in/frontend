import { useState, type FC, type FormEvent } from "react";
import { ModalCloseButton, ModalShell } from "@/components/ui";
import {
    REPORT_REASON_LABEL_MAP,
    type AdminResolveReportRequestDTO,
    type CommunityReportDTO,
} from "@/features/community";

interface ResolveReportModalProps {
    isOpen: boolean;
    report: CommunityReportDTO | null;
    isSubmitting: boolean;
    onClose: () => void;
    onSubmit: (
        reportId: string,
        payload: AdminResolveReportRequestDTO
    ) => Promise<void>;
}

const MUTE_PRESETS: ReadonlyArray<{ label: string; minutes: number }> = [
    { label: "No mute", minutes: 0 },
    { label: "15 min", minutes: 15 },
    { label: "1 hour", minutes: 60 },
    { label: "24 hours", minutes: 1440 },
    { label: "7 days", minutes: 10080 },
];

const ResolveReportFormBody: FC<{
    report: CommunityReportDTO;
    isSubmitting: boolean;
    onClose: () => void;
    onSubmit: (
        reportId: string,
        payload: AdminResolveReportRequestDTO
    ) => Promise<void>;
}> = ({ report, isSubmitting, onClose, onSubmit }) => {
    const [status, setStatus] = useState<"REVIEWED" | "DISMISSED">("REVIEWED");
    const [resolutionNote, setResolutionNote] = useState("");
    const [deleteMessage, setDeleteMessage] = useState(false);
    const [muteSenderMinutes, setMuteSenderMinutes] = useState(0);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        await onSubmit(report.id, {
            status,
            resolutionNote: resolutionNote.trim() || undefined,
            deleteMessage: status === "REVIEWED" ? deleteMessage : false,
            muteSenderMinutes:
                status === "REVIEWED" && muteSenderMinutes > 0
                    ? muteSenderMinutes
                    : undefined,
        });
    };

    const reportedName =
        report.message?.senderName?.trim() ||
        (report.reportedUser
            ? `${report.reportedUser.firstName} ${report.reportedUser.lastName}`.trim()
            : report.message?.sender
            ? `${report.message.sender.firstName} ${report.message.sender.lastName}`.trim()
            : "User");

    return (
        <form onSubmit={handleSubmit}>
            <div className="px-5 py-4 border-b border-border-muted flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-semibold text-text-primary">
                        Review Report
                    </h3>
                    <p className="text-xs text-text-secondary mt-0.5">
                        {REPORT_REASON_LABEL_MAP[report.reason] ?? report.reason} ·{" "}
                        Against {reportedName}
                    </p>
                </div>
                <ModalCloseButton
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-panel-2 transition-colors cursor-pointer"
                />
            </div>

            <div className="p-5 space-y-4 text-xs">
                {report.message && (
                    <div className="p-3 rounded-lg bg-panel-2 border border-border-muted space-y-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-text-secondary">
                            Reported Message
                        </span>
                        <p className="text-text-primary whitespace-pre-wrap break-words">
                            {report.message.isDeleted
                                ? "[Message already deleted]"
                                : report.message.body}
                        </p>
                    </div>
                )}

                {report.details && (
                    <div className="p-2.5 rounded-lg bg-panel-2/50 border border-border-muted/70 text-text-secondary">
                        <span className="font-semibold text-text-primary mr-1">
                            Reporter details:
                        </span>
                        {report.details}
                    </div>
                )}

                <div className="space-y-1.5">
                    <label className="block font-medium text-text-primary">
                        Resolution Decision
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                        <button
                            type="button"
                            onClick={() => setStatus("REVIEWED")}
                            className={`px-3 py-2 rounded-lg border font-semibold transition-colors cursor-pointer ${
                                status === "REVIEWED"
                                    ? "bg-primary-green/15 text-primary-green border-primary-green/45"
                                    : "bg-panel-2 text-text-secondary border-border-muted hover:text-text-primary"
                            }`}
                        >
                            Mark Reviewed
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatus("DISMISSED")}
                            className={`px-3 py-2 rounded-lg border font-semibold transition-colors cursor-pointer ${
                                status === "DISMISSED"
                                    ? "bg-muted text-text-primary border-text-secondary/40"
                                    : "bg-panel-2 text-text-secondary border-border-muted hover:text-text-primary"
                            }`}
                        >
                            Dismiss Report
                        </button>
                    </div>
                </div>

                {status === "REVIEWED" && (
                    <div className="space-y-3 p-3 rounded-lg bg-panel-2/60 border border-border-muted">
                        {!report.message?.isDeleted && (
                            <label className="inline-flex items-center gap-2 cursor-pointer text-text-primary">
                                <input
                                    type="checkbox"
                                    checked={deleteMessage}
                                    onChange={(e) => setDeleteMessage(e.target.checked)}
                                    className="accent-rose-500"
                                />
                                <span>Delete reported message from channel</span>
                            </label>
                        )}

                        <div className="space-y-1.5">
                            <label className="block font-medium text-text-primary">
                                Mute Sender (optional)
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                                {MUTE_PRESETS.map((preset) => (
                                    <button
                                        key={preset.minutes}
                                        type="button"
                                        onClick={() =>
                                            setMuteSenderMinutes(preset.minutes)
                                        }
                                        className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                                            muteSenderMinutes === preset.minutes
                                                ? "bg-amber-500/15 text-amber-400 border-amber-500/40"
                                                : "bg-panel border-border-muted text-text-secondary hover:text-text-primary"
                                        }`}
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                <div className="space-y-1.5">
                    <label className="block font-medium text-text-primary">
                        Resolution Note (optional)
                    </label>
                    <textarea
                        value={resolutionNote}
                        onChange={(e) => setResolutionNote(e.target.value)}
                        rows={2}
                        maxLength={400}
                        placeholder="Internal moderation notes..."
                        className="w-full rounded-lg bg-panel-2 border border-border-muted px-3 py-2 text-text-primary focus:outline-none focus:border-primary-green resize-none"
                    />
                </div>
            </div>

            <div className="px-5 py-3.5 border-t border-border-muted flex items-center justify-end gap-2 bg-panel-2/40">
                <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-panel-2 transition-colors cursor-pointer"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-primary-green hover:bg-primary-green-hover text-white transition-colors disabled:opacity-50 cursor-pointer"
                >
                    {isSubmitting ? "Saving..." : "Confirm Resolution"}
                </button>
            </div>
        </form>
    );
};

export const ResolveReportModal: FC<ResolveReportModalProps> = ({
    isOpen,
    report,
    isSubmitting,
    onClose,
    onSubmit,
}) => {
    return (
        <ModalShell
            isOpen={isOpen && Boolean(report)}
            onClose={onClose}
            ariaLabel="Resolve Community Report"
            panelClassName="max-w-lg bg-panel border border-border-muted rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
            {isOpen && report && (
                <ResolveReportFormBody
                    key={report.id}
                    report={report}
                    isSubmitting={isSubmitting}
                    onClose={onClose}
                    onSubmit={onSubmit}
                />
            )}
        </ModalShell>
    );
};
