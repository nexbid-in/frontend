import { useState, type FC, type FormEvent } from "react";
import { ModalCloseButton, ModalShell, Spinner } from "@/components/ui";
import {
    TICKET_CATEGORIES,
    TICKET_PRIORITIES,
    TicketAttachmentUploader,
    useCreateTicketMutation,
    useTicketContextOrdersQuery,
    useTicketContextTopupsQuery,
    type PendingTicketAttachment,
    type SupportTicketSummaryDTO,
    type TicketCategory,
    type TicketPriority,
} from "@/features/tickets";
import { formatDateTimeINR, formatINR } from "@/utils";

interface CreateTicketModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreated?: (ticket: SupportTicketSummaryDTO) => void;
}

const MIN_SUBJECT = 3;
const MAX_SUBJECT = 150;
const MIN_DESCRIPTION = 10;
const MAX_DESCRIPTION = 4000;

export const CreateTicketModal: FC<CreateTicketModalProps> = ({
    isOpen,
    onClose,
    onCreated,
}) => {
    const [category, setCategory] = useState<TicketCategory>("PAYMENTS_AND_WALLET");
    const [priority, setPriority] = useState<TicketPriority>("MEDIUM");
    const [subject, setSubject] = useState("");
    const [description, setDescription] = useState("");
    const [relatedOrderId, setRelatedOrderId] = useState("");
    const [relatedPaymentOrderId, setRelatedPaymentOrderId] = useState("");
    const [attachments, setAttachments] = useState<PendingTicketAttachment[]>([]);
    const [errors, setErrors] = useState<{ subject?: string; description?: string }>({});

    const createMutation = useCreateTicketMutation();

    const { data: recentOrders = [], isLoading: isOrdersLoading } =
        useTicketContextOrdersQuery(category, isOpen);

    const { data: recentTopupsData, isLoading: isTopupsLoading } =
        useTicketContextTopupsQuery(category, isOpen);
    const recentTopups = recentTopupsData?.orders ?? [];

    const resetForm = () => {
        setCategory("PAYMENTS_AND_WALLET");
        setPriority("MEDIUM");
        setSubject("");
        setDescription("");
        setRelatedOrderId("");
        setRelatedPaymentOrderId("");
        attachments.forEach((a) => {
            if (a.previewUrl.startsWith("blob:")) {
                URL.revokeObjectURL(a.previewUrl);
            }
        });
        setAttachments([]);
        setErrors({});
    };

    const handleClose = () => {
        if (createMutation.isPending) return;
        resetForm();
        onClose();
    };

    const handleCategoryChange = (nextCategory: TicketCategory) => {
        setCategory(nextCategory);
        if (nextCategory !== "ORDERS_AND_TRADING") {
            setRelatedOrderId("");
        }
        if (nextCategory !== "PAYMENTS_AND_WALLET") {
            setRelatedPaymentOrderId("");
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (createMutation.isPending) return;

        const trimmedSubject = subject.trim();
        const trimmedDescription = description.trim();
        const nextErrors: { subject?: string; description?: string } = {};

        if (trimmedSubject.length < MIN_SUBJECT || trimmedSubject.length > MAX_SUBJECT) {
            nextErrors.subject = `Subject must be between ${MIN_SUBJECT} and ${MAX_SUBJECT} characters.`;
        }
        if (
            trimmedDescription.length < MIN_DESCRIPTION ||
            trimmedDescription.length > MAX_DESCRIPTION
        ) {
            nextErrors.description = `Description must be between ${MIN_DESCRIPTION} and ${MAX_DESCRIPTION} characters.`;
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            return;
        }

        setErrors({});
        try {
            const created = await createMutation.mutateAsync({
                payload: {
                    category,
                    priority,
                    subject: trimmedSubject,
                    description: trimmedDescription,
                    relatedOrderId:
                        category === "ORDERS_AND_TRADING" && relatedOrderId
                            ? relatedOrderId
                            : undefined,
                    relatedPaymentOrderId:
                        category === "PAYMENTS_AND_WALLET" && relatedPaymentOrderId
                            ? relatedPaymentOrderId
                            : undefined,
                },
                files: attachments.map((a) => a.file),
            });
            resetForm();
            onCreated?.(created);
            onClose();
        } catch {
            // Toast feedback handled by mutation hook
        }
    };

    const selectedCategoryMeta = TICKET_CATEGORIES.find((c) => c.value === category);

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={handleClose}
            ariaLabelledBy="create-ticket-modal-title"
            panelClassName="max-w-xl bg-dash-panel border border-dash-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150"
        >
            <header className="px-6 py-4 border-b border-dash-border flex items-center justify-between shrink-0">
                <div>
                    <h2
                        id="create-ticket-modal-title"
                        className="text-base font-semibold text-dash-text"
                    >
                        Raise a Support Ticket
                    </h2>
                    <p className="text-xs text-dash-text-muted mt-0.5">
                        Describe your issue and optionally link an order or payment for faster resolution.
                    </p>
                </div>
                <ModalCloseButton
                    onClick={handleClose}
                    disabled={createMutation.isPending}
                    ariaLabel="Close create ticket modal"
                />
            </header>

            <form
                onSubmit={handleSubmit}
                className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-5"
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-dash-text-muted mb-1.5">
                            Category
                        </label>
                        <select
                            value={category}
                            onChange={(e) =>
                                handleCategoryChange(e.target.value as TicketCategory)
                            }
                            disabled={createMutation.isPending}
                            className="w-full bg-dash-panel-2 border border-dash-border rounded-lg px-3 py-2 text-xs sm:text-sm text-dash-text focus:outline-none focus:border-primary-green cursor-pointer"
                        >
                            {TICKET_CATEGORIES.map((item) => (
                                <option key={item.value} value={item.value}>
                                    {item.label}
                                </option>
                            ))}
                        </select>
                        {selectedCategoryMeta && (
                            <p className="text-[11px] text-dash-text-muted mt-1 leading-snug">
                                {selectedCategoryMeta.description}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-dash-text-muted mb-1.5">
                            Priority
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            {TICKET_PRIORITIES.map((item) => {
                                const isSelected = priority === item.value;
                                return (
                                    <button
                                        key={item.value}
                                        type="button"
                                        onClick={() => setPriority(item.value)}
                                        disabled={createMutation.isPending}
                                        className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                                            isSelected
                                                ? "bg-primary-green/15 border-primary-green/50 text-primary-green"
                                                : "bg-dash-panel-2 border-dash-border text-dash-text-muted hover:text-dash-text"
                                        }`}
                                    >
                                        <span
                                            className={`w-1.5 h-1.5 rounded-full ${item.dotClass}`}
                                        />
                                        <span>{item.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {category === "ORDERS_AND_TRADING" && (
                    <div className="rounded-xl border border-dash-border bg-dash-panel-2/40 p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <label className="text-[11px] font-semibold uppercase tracking-wider text-dash-text-muted">
                                Link an Order (Optional)
                            </label>
                            {isOrdersLoading && <Spinner size="sm" />}
                        </div>
                        <select
                            value={relatedOrderId}
                            onChange={(e) => setRelatedOrderId(e.target.value)}
                            disabled={createMutation.isPending || isOrdersLoading}
                            className="w-full bg-dash-panel border border-dash-border rounded-lg px-3 py-2 text-xs text-dash-text focus:outline-none focus:border-primary-green cursor-pointer"
                        >
                            <option value="">No specific order linked</option>
                            {recentOrders.slice(0, 20).map((order) => (
                                <option key={order.id} value={order.id}>
                                    {order.symbol} · {order.side} {order.quantity} ({order.orderType}) · {order.status} · {formatDateTimeINR(order.createdAt)}
                                </option>
                            ))}
                        </select>
                        {!isOrdersLoading && recentOrders.length === 0 && (
                            <p className="text-[11px] text-dash-text-muted">
                                No recent orders found on your account.
                            </p>
                        )}
                    </div>
                )}

                {category === "PAYMENTS_AND_WALLET" && (
                    <div className="rounded-xl border border-dash-border bg-dash-panel-2/40 p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <label className="text-[11px] font-semibold uppercase tracking-wider text-dash-text-muted">
                                Link a Top-up Payment (Optional)
                            </label>
                            {isTopupsLoading && <Spinner size="sm" />}
                        </div>
                        <select
                            value={relatedPaymentOrderId}
                            onChange={(e) => setRelatedPaymentOrderId(e.target.value)}
                            disabled={createMutation.isPending || isTopupsLoading}
                            className="w-full bg-dash-panel border border-dash-border rounded-lg px-3 py-2 text-xs text-dash-text focus:outline-none focus:border-primary-green cursor-pointer"
                        >
                            <option value="">No specific payment linked</option>
                            {recentTopups.map((topup) => (
                                <option key={topup.id} value={topup.id}>
                                    {topup.id} · ₹{formatINR(topup.realAmount)} → ₹{formatINR(topup.virtualAmount)} · {topup.status} · {formatDateTimeINR(topup.createdAt)}
                                </option>
                            ))}
                        </select>
                        {!isTopupsLoading && recentTopups.length === 0 && (
                            <p className="text-[11px] text-dash-text-muted">
                                No recent wallet top-ups found.
                            </p>
                        )}
                    </div>
                )}

                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-dash-text-muted">
                            Subject
                        </label>
                        <span className="text-[11px] text-dash-text-muted">
                            {subject.trim().length}/{MAX_SUBJECT}
                        </span>
                    </div>
                    <input
                        type="text"
                        value={subject}
                        onChange={(e) => {
                            setSubject(e.target.value);
                            if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
                        }}
                        maxLength={MAX_SUBJECT}
                        disabled={createMutation.isPending}
                        placeholder="Brief summary of the issue (e.g. Razorpay top-up debited but margin not credited)"
                        className="w-full bg-dash-panel-2 border border-dash-border rounded-lg px-3 py-2 text-xs sm:text-sm text-dash-text placeholder:text-dash-text-muted/60 focus:outline-none focus:border-primary-green"
                    />
                    {errors.subject && (
                        <p className="text-xs text-rose-400 mt-1">{errors.subject}</p>
                    )}
                </div>

                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-dash-text-muted">
                            Description
                        </label>
                        <span className="text-[11px] text-dash-text-muted">
                            {description.trim().length}/{MAX_DESCRIPTION}
                        </span>
                    </div>
                    <textarea
                        value={description}
                        onChange={(e) => {
                            setDescription(e.target.value);
                            if (errors.description) {
                                setErrors((prev) => ({ ...prev, description: undefined }));
                            }
                        }}
                        rows={5}
                        maxLength={MAX_DESCRIPTION}
                        disabled={createMutation.isPending}
                        placeholder="Include exact details, timestamps, or error messages so our team can help quickly..."
                        className="w-full bg-dash-panel-2 border border-dash-border rounded-lg px-3 py-2.5 text-xs sm:text-sm text-dash-text placeholder:text-dash-text-muted/60 focus:outline-none focus:border-primary-green resize-y min-h-[110px]"
                    />
                    {errors.description && (
                        <p className="text-xs text-rose-400 mt-1">{errors.description}</p>
                    )}
                </div>

                <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-dash-text-muted mb-1.5">
                        Screenshots (Optional)
                    </label>
                    <TicketAttachmentUploader
                        attachments={attachments}
                        onChange={setAttachments}
                        disabled={createMutation.isPending}
                        variant="dash"
                    />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-dash-border">
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={createMutation.isPending}
                        className="px-4 py-2 rounded-lg border border-dash-border bg-dash-panel-2 text-xs font-medium text-dash-text-muted hover:text-dash-text transition-colors cursor-pointer disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={createMutation.isPending}
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                        {createMutation.isPending ? (
                            <>
                                <Spinner size="sm" />
                                <span>Submitting...</span>
                            </>
                        ) : (
                            <span>Submit Ticket</span>
                        )}
                    </button>
                </div>
            </form>
        </ModalShell>
    );
};
