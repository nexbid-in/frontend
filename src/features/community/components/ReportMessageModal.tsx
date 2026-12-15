import { useState, type FC, type FormEvent } from "react";
import { ModalCloseButton, ModalShell } from "@/components/ui";
import { COMMUNITY_REPORT_REASONS } from "../constants/communityMeta";
import type { CommunityReportReason, ReportMessageRequestDTO } from "../types";

interface ReportMessageModalProps {
    isOpen: boolean;
    messagePreview: string;
    isSubmitting: boolean;
    onClose: () => void;
    onSubmit: (payload: ReportMessageRequestDTO) => Promise<void>;
}

export const ReportMessageModal: FC<ReportMessageModalProps> = ({
    isOpen,
    messagePreview,
    isSubmitting,
    onClose,
    onSubmit,
}) => {
    const [reason, setReason] = useState<CommunityReportReason>("SPAM");
    const [details, setDetails] = useState("");

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        await onSubmit({
            reason,
            details: details.trim() || undefined,
        });
        setDetails("");
        setReason("SPAM");
    };

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            ariaLabel="Report message"
            panelClassName="max-w-md bg-dash-panel border border-dash-border rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
            <form onSubmit={handleSubmit}>
                <div className="px-5 py-4 border-b border-dash-border flex items-center justify-between">
                    <div>
                        <h3 className="text-sm font-semibold text-dash-text">
                            Report Message
                        </h3>
                        <p className="text-[11px] text-dash-text-muted mt-0.5">
                            Help keep NexBid Community safe and constructive.
                        </p>
                    </div>
                    <ModalCloseButton onClick={onClose} disabled={isSubmitting} />
                </div>

                <div className="p-5 space-y-4">
                    {messagePreview && (
                        <div className="p-2.5 rounded-lg bg-dash-panel-2 border border-dash-border text-xs text-dash-text-muted line-clamp-2">
                            “{messagePreview}”
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="block text-xs font-medium text-dash-text">
                            Reason
                        </label>
                        <div className="space-y-1.5">
                            {COMMUNITY_REPORT_REASONS.map((item) => {
                                const selected = reason === item.value;
                                return (
                                    <label
                                        key={item.value}
                                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                                            selected
                                                ? "bg-primary-green/10 border-primary-green/40"
                                                : "bg-dash-panel-2/60 border-dash-border hover:border-dash-text-muted/40"
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="reportReason"
                                            value={item.value}
                                            checked={selected}
                                            onChange={() => setReason(item.value)}
                                            className="mt-0.5 accent-primary-green"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold text-dash-text">
                                                {item.label}
                                            </p>
                                            <p className="text-[11px] text-dash-text-muted">
                                                {item.description}
                                            </p>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label
                            htmlFor="report-details"
                            className="block text-xs font-medium text-dash-text"
                        >
                            Additional details (optional)
                        </label>
                        <textarea
                            id="report-details"
                            value={details}
                            onChange={(e) => setDetails(e.target.value)}
                            maxLength={500}
                            rows={3}
                            placeholder="Provide context for moderators..."
                            className="w-full rounded-xl bg-dash-panel-2 border border-dash-border px-3 py-2 text-xs text-dash-text placeholder:text-dash-text-muted focus:outline-none focus:border-primary-green resize-none"
                        />
                    </div>
                </div>

                <div className="px-5 py-3.5 border-t border-dash-border flex items-center justify-end gap-2 bg-dash-panel-2/40">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="px-3.5 py-2 rounded-lg text-xs font-medium text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors disabled:opacity-50 cursor-pointer"
                    >
                        {isSubmitting ? "Submitting..." : "Submit Report"}
                    </button>
                </div>
            </form>
        </ModalShell>
    );
};
