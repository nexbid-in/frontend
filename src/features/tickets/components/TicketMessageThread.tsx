import { Fragment, useEffect, useRef, useState, type FC } from "react";
import { ImageLightboxModal } from "./ImageLightboxModal";
import type { TicketMessageResponseDTO } from "../types";

interface TicketMessageThreadProps {
    messages: TicketMessageResponseDTO[];
    perspective?: "USER" | "ADMIN";
    variant?: "dash" | "admin";
    emptyText?: string;
}

function getLocalDateKey(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
    ).padStart(2, "0")}`;
}

function formatDateSeparatorLabel(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";

    const now = new Date();
    const todayKey = getLocalDateKey(now.toISOString());
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const yesterdayKey = getLocalDateKey(yesterday.toISOString());
    const targetKey = getLocalDateKey(iso);

    if (targetKey === todayKey) return "Today";
    if (targetKey === yesterdayKey) return "Yesterday";

    return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function formatMessageTime(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
}

export const TicketMessageThread: FC<TicketMessageThreadProps> = ({
    messages,
    perspective = "USER",
    variant = "dash",
    emptyText = "No messages yet.",
}) => {
    const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
    const bottomRef = useRef<HTMLDivElement>(null);
    const prevCountRef = useRef<number>(messages.length);

    useEffect(() => {
        if (messages.length !== prevCountRef.current) {
            prevCountRef.current = messages.length;
            bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
    }, [messages.length]);

    const isAdminTheme = variant === "admin";
    const systemPillClass = isAdminTheme
        ? "bg-panel-2/80 border-border-muted text-text-secondary"
        : "bg-dash-panel-2/80 border-dash-border text-dash-text-muted";
    const datePillClass = isAdminTheme
        ? "bg-panel-2 border-border-muted text-text-secondary"
        : "bg-dash-panel-2 border-dash-border text-dash-text-muted";
    const incomingBubbleClass = isAdminTheme
        ? "bg-panel-2/90 border-border-muted text-text-primary"
        : "bg-dash-panel-2/90 border-dash-border text-dash-text";
    const outgoingBubbleClass = isAdminTheme
        ? "bg-emerald-500/[0.09] border-emerald-500/25 text-text-primary"
        : "bg-emerald-500/[0.09] border-emerald-500/25 text-dash-text";
    const metaTextClass = isAdminTheme ? "text-text-secondary" : "text-dash-text-muted";
    const thumbBorderClass = isAdminTheme
        ? "border-border-muted hover:border-primary-green"
        : "border-dash-border hover:border-primary-green";

    if (messages.length === 0) {
        return (
            <div className={`py-12 text-center text-xs ${metaTextClass}`}>
                {emptyText}
            </div>
        );
    }

    return (
        <>
            <div className="space-y-2.5">
                {messages.map((msg, index) => {
                    const currentDateKey = getLocalDateKey(msg.createdAt);
                    const prevDateKey =
                        index > 0 ? getLocalDateKey(messages[index - 1].createdAt) : "";
                    const showDateDivider =
                        Boolean(currentDateKey) && currentDateKey !== prevDateKey;
                    const timeLabel = formatMessageTime(msg.createdAt);

                    const dateDivider = showDateDivider ? (
                        <div className="flex justify-center py-1.5">
                            <span
                                className={`px-2.5 py-0.5 rounded-full border text-[10px] font-medium ${datePillClass}`}
                            >
                                {formatDateSeparatorLabel(msg.createdAt)}
                            </span>
                        </div>
                    ) : null;

                    if (msg.senderRole === "SYSTEM") {
                        return (
                            <Fragment key={msg.id}>
                                {dateDivider}
                                <div className="flex items-center gap-3 my-3.5">
                                    <div
                                        className={`flex-1 h-px ${
                                            isAdminTheme
                                                ? "bg-border-muted/60"
                                                : "bg-dash-border/60"
                                        }`}
                                    />
                                    <div
                                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] max-w-[85%] text-center ${systemPillClass}`}
                                    >
                                        <span className="w-1.5 h-1.5 rounded-full bg-primary-green/80 shrink-0" />
                                        <span>{msg.body}</span>
                                        {timeLabel && (
                                            <span className="opacity-65 text-[10px] shrink-0 tabular-nums">
                                                · {timeLabel}
                                            </span>
                                        )}
                                    </div>
                                    <div
                                        className={`flex-1 h-px ${
                                            isAdminTheme
                                                ? "bg-border-muted/60"
                                                : "bg-dash-border/60"
                                        }`}
                                    />
                                </div>
                            </Fragment>
                        );
                    }

                    const isOutgoing = msg.senderRole === perspective;
                    const hasAttachments = Boolean(
                        msg.attachmentUrls && msg.attachmentUrls.length > 0
                    );

                    return (
                        <Fragment key={msg.id}>
                            {dateDivider}
                            <div
                                className={`flex flex-col ${
                                    isOutgoing ? "items-end" : "items-start"
                                }`}
                            >
                                <div
                                    className={`max-w-[82%] sm:max-w-[76%] min-w-[84px] rounded-2xl border px-3.5 pt-2.5 pb-2 text-[13px] leading-relaxed ${
                                        isOutgoing
                                            ? `${outgoingBubbleClass} rounded-tr-xs`
                                            : `${incomingBubbleClass} rounded-tl-xs`
                                    }`}
                                >
                                    <p className="whitespace-pre-wrap break-words">
                                        {msg.body}
                                    </p>

                                    {hasAttachments && (
                                        <div className="mt-2.5 flex flex-wrap gap-2">
                                            {msg.attachmentUrls.map((url, idx) => (
                                                <button
                                                    key={`${msg.id}-att-${idx}`}
                                                    type="button"
                                                    onClick={() => setPreviewImageUrl(url)}
                                                    className={`group relative w-24 h-20 rounded-lg border overflow-hidden transition-colors cursor-pointer ${thumbBorderClass}`}
                                                    title="Click to preview image"
                                                >
                                                    <img
                                                        src={url}
                                                        alt={`Attachment ${idx + 1}`}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-150"
                                                    />
                                                    <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                                                        <svg
                                                            className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            viewBox="0 0 24 24"
                                                            strokeWidth="2"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607ZM10.5 7.5v6m3-3h-6"
                                                            />
                                                        </svg>
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {timeLabel && (
                                        <div className="flex justify-end mt-1">
                                            <span
                                                className={`text-[10px] leading-none opacity-65 tabular-nums select-none whitespace-nowrap ${metaTextClass}`}
                                            >
                                                {timeLabel}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </Fragment>
                    );
                })}
                <div ref={bottomRef} />
            </div>

            <ImageLightboxModal
                imageUrl={previewImageUrl}
                onClose={() => setPreviewImageUrl(null)}
                variant={variant}
            />
        </>
    );
};
