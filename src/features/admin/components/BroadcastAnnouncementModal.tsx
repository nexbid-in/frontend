import { useId, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ModalCloseButton, ModalShell, Spinner } from "@/components/ui";
import { notificationService, type NotificationSeverity } from "@/features/notifications";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";

interface BroadcastAnnouncementModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const SEVERITY_OPTIONS: Array<{
    value: NotificationSeverity;
    label: string;
    activeClass: string;
    previewContainerClass: string;
    icon: ReactNode;
}> = [
    {
        value: "INFO",
        label: "Info",
        activeClass: "border-blue-500/50 bg-blue-500/15 text-blue-400",
        previewContainerClass: "bg-blue-500/15 text-blue-400",
        icon: (
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z"
                    clipRule="evenodd"
                />
            </svg>
        ),
    },
    {
        value: "SUCCESS",
        label: "Success",
        activeClass: "border-emerald-500/50 bg-emerald-500/15 text-emerald-400",
        previewContainerClass: "bg-emerald-500/15 text-emerald-400",
        icon: (
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
                    clipRule="evenodd"
                />
            </svg>
        ),
    },
    {
        value: "WARNING",
        label: "Warning",
        activeClass: "border-amber-500/50 bg-amber-500/15 text-amber-400",
        previewContainerClass: "bg-amber-500/15 text-amber-400",
        icon: (
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                <path
                    fillRule="evenodd"
                    d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z"
                    clipRule="evenodd"
                />
            </svg>
        ),
    },
    {
        value: "CRITICAL",
        label: "Critical",
        activeClass: "border-rose-500/50 bg-rose-500/15 text-rose-400",
        previewContainerClass: "bg-rose-500/15 text-rose-400",
        icon: (
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z"
                    clipRule="evenodd"
                />
            </svg>
        ),
    },
];

export function BroadcastAnnouncementModal({
    isOpen,
    onClose,
}: BroadcastAnnouncementModalProps) {
    const titleId = useId();
    const dispatch = useAppDispatch();
    const queryClient = useQueryClient();

    const [title, setTitle] = useState("");
    const [message, setMessage] = useState("");
    const [severity, setSeverity] = useState<NotificationSeverity>("INFO");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState<{
        title?: string;
        message?: string;
        form?: string;
    }>({});

    const resetAndClose = () => {
        if (isSubmitting) return;
        setTitle("");
        setMessage("");
        setSeverity("INFO");
        setErrors({});
        onClose();
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const trimmedTitle = title.trim();
        const trimmedMessage = message.trim();

        const nextErrors: { title?: string; message?: string } = {};
        if (!trimmedTitle) {
            nextErrors.title = "Please enter an announcement title.";
        } else if (trimmedTitle.length > 120) {
            nextErrors.title = "Title must be 120 characters or fewer.";
        }

        if (!trimmedMessage) {
            nextErrors.message = "Please enter the announcement message.";
        } else if (trimmedMessage.length > 1000) {
            nextErrors.message = "Message must be 1000 characters or fewer.";
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            return;
        }

        setErrors({});
        setIsSubmitting(true);

        try {
            await notificationService.broadcastSystemNotification({
                title: trimmedTitle,
                message: trimmedMessage,
                severity,
            });
            await queryClient.invalidateQueries({ queryKey: ["admin", "broadcasts"] });
            dispatch(
                showToast({
                    type: "success",
                    title: "Announcement Broadcasted",
                    message: "Global notification sent to all active users.",
                })
            );
            setTitle("");
            setMessage("");
            setSeverity("INFO");
            onClose();
        } catch (err) {
            const errorMessage =
                err instanceof Error && err.message
                    ? err.message
                    : "Failed to broadcast announcement.";
            setErrors({ form: errorMessage });
            dispatch(
                showToast({
                    type: "error",
                    title: "Broadcast Failed",
                    message: errorMessage,
                })
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen || typeof document === "undefined") return null;

    const selectedSeverity =
        SEVERITY_OPTIONS.find((opt) => opt.value === severity) ?? SEVERITY_OPTIONS[0];

    return createPortal(
        <div className="admin-theme">
            <ModalShell
                isOpen={isOpen}
                onClose={resetAndClose}
                ariaLabelledBy={titleId}
                closeOnBackdropClick={!isSubmitting}
                closeOnEscape={!isSubmitting}
                zIndexClassName="z-[70]"
                panelClassName="max-w-xl bg-panel border border-border-muted rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150"
            >
                <div className="px-6 py-4 border-b border-border-muted flex items-center justify-between gap-4 shrink-0 bg-panel">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-primary-green/10 border border-primary-green/25 text-primary-green flex items-center justify-center shrink-0">
                            <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M3 11l18-5v12L3 14v-3z" />
                                <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
                            </svg>
                        </div>
                        <div className="min-w-0">
                            <h2 id={titleId} className="text-base font-semibold text-text-primary truncate">
                                Broadcast Announcement
                            </h2>
                            <p className="text-xs text-text-secondary mt-0.5 truncate">
                                Delivered in real-time to all active users via Notification Center.
                            </p>
                        </div>
                    </div>
                    <ModalCloseButton
                        onClick={resetAndClose}
                        disabled={isSubmitting}
                        className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-panel-2 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                    />
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
                    <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar">
                        {errors.form && (
                            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-400">
                                {errors.form}
                            </div>
                        )}

                        <div>
                            <label
                                htmlFor="broadcast-severity"
                                className="block text-xs font-medium text-text-secondary mb-2"
                            >
                                Severity Level
                            </label>
                            <div id="broadcast-severity" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {SEVERITY_OPTIONS.map((option) => {
                                    const isSelected = severity === option.value;
                                    return (
                                        <button
                                            key={option.value}
                                            type="button"
                                            disabled={isSubmitting}
                                            onClick={() => setSeverity(option.value)}
                                            className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50 ${
                                                isSelected
                                                    ? option.activeClass
                                                    : "border-border-muted bg-panel-2 text-text-secondary hover:text-text-primary hover:border-text-secondary/40"
                                            }`}
                                        >
                                            {option.icon}
                                            <span>{option.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label
                                    htmlFor="broadcast-title"
                                    className="block text-xs font-medium text-text-secondary"
                                >
                                    Title <span className="text-rose-400">*</span>
                                </label>
                                <span className="text-[11px] text-text-secondary">
                                    {title.length}/120
                                </span>
                            </div>
                            <input
                                id="broadcast-title"
                                type="text"
                                value={title}
                                onChange={(e) => {
                                    setTitle(e.target.value);
                                    if (errors.title) {
                                        setErrors((prev) => ({ ...prev, title: undefined }));
                                    }
                                }}
                                disabled={isSubmitting}
                                maxLength={120}
                                placeholder="e.g., Scheduled Maintenance Window"
                                className={`w-full rounded-xl border bg-panel-2 px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/55 focus:outline-none transition-colors disabled:opacity-60 ${
                                    errors.title
                                        ? "border-rose-500/60 focus:border-rose-500"
                                        : "border-border-muted focus:border-primary-green"
                                }`}
                            />
                            {errors.title && (
                                <p className="text-xs text-rose-400 mt-1.5">{errors.title}</p>
                            )}
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label
                                    htmlFor="broadcast-message"
                                    className="block text-xs font-medium text-text-secondary"
                                >
                                    Message <span className="text-rose-400">*</span>
                                </label>
                                <span className="text-[11px] text-text-secondary">
                                    {message.length}/1000
                                </span>
                            </div>
                            <textarea
                                id="broadcast-message"
                                rows={3}
                                value={message}
                                onChange={(e) => {
                                    setMessage(e.target.value);
                                    if (errors.message) {
                                        setErrors((prev) => ({ ...prev, message: undefined }));
                                    }
                                }}
                                disabled={isSubmitting}
                                maxLength={1000}
                                placeholder="Write the announcement details for users..."
                                className={`w-full rounded-xl border bg-panel-2 px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/55 focus:outline-none transition-colors resize-none disabled:opacity-60 ${
                                    errors.message
                                        ? "border-rose-500/60 focus:border-rose-500"
                                        : "border-border-muted focus:border-primary-green"
                                }`}
                            />
                            {errors.message && (
                                <p className="text-xs text-rose-400 mt-1.5">{errors.message}</p>
                            )}
                        </div>

                        <div className="rounded-xl border border-border-muted bg-panel-2/60 p-3.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary mb-2.5">
                                Live User Preview
                            </p>
                            <div className="rounded-lg border border-border-muted bg-panel px-3.5 py-3 flex items-start gap-3">
                                <div
                                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${selectedSeverity.previewContainerClass}`}
                                >
                                    {selectedSeverity.icon}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[13px] font-semibold text-text-primary truncate">
                                            {title.trim() || "Announcement Title"}
                                        </span>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <span className="text-[11px] text-text-secondary/75">
                                                Just now
                                            </span>
                                            <span className="w-2 h-2 rounded-full bg-primary-green shrink-0" />
                                        </div>
                                    </div>
                                    <p className="text-xs text-text-secondary mt-1 leading-relaxed line-clamp-2 break-words">
                                        {message.trim() || "Your announcement message will appear here for all users."}
                                    </p>
                                    <div className="mt-2">
                                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-dash-accent/12 text-dash-accent border border-dash-accent/25">
                                            Announcement
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="px-6 py-4 border-t border-border-muted bg-panel flex items-center justify-end gap-3 shrink-0">
                        <button
                            type="button"
                            onClick={resetAndClose}
                            disabled={isSubmitting}
                            className="px-4 py-2 rounded-lg border border-border-muted text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-panel-2 transition-colors cursor-pointer disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-4 py-2 rounded-lg bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                        >
                            {isSubmitting && <Spinner size="sm" />}
                            <span>{isSubmitting ? "Broadcasting..." : "Send Broadcast"}</span>
                        </button>
                    </div>
                </form>
            </ModalShell>
        </div>,
        document.body
    );
}
