import { useEffect, useRef, useState, type FC } from "react";
import { formatDateTimeINR } from "@/utils";
import { ImageLightboxModal } from "./ImageLightboxModal";
import type { TicketMessageResponseDTO } from "../types";

interface TicketMessageThreadProps {
    messages: TicketMessageResponseDTO[];
    perspective?: "USER" | "ADMIN";
    variant?: "dash" | "admin";
    emptyText?: string;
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
        ? "bg-panel-2 border-border-muted text-text-secondary"
        : "bg-dash-panel-2 border-dash-border text-dash-text-muted";
    const incomingBubbleClass = isAdminTheme
        ? "bg-panel-2 border-border-muted text-text-primary"
        : "bg-dash-panel-2 border-dash-border text-dash-text";
    const outgoingBubbleClass = isAdminTheme
        ? "bg-primary-green/12 border-primary-green/30 text-text-primary"
        : "bg-primary-green/12 border-primary-green/30 text-dash-text";
    const metaTextClass = isAdminTheme ? "text-text-secondary" : "text-dash-text-muted";
    const thumbBorderClass = isAdminTheme
        ? "border-border-muted hover:border-primary-green"
        : "border-dash-border hover:border-primary-green";

    if (messages.length === 0) {
        return (
            <div className={`py-10 text-center text-xs ${metaTextClass}`}>
                {emptyText}
            </div>
        );
    }

    return (
        <>
            <div className="space-y-4">
                {messages.map((msg) => {
                    if (msg.senderRole === "SYSTEM") {
                        return (
                            <div key={msg.id} className="flex justify-center my-2">
                                <div
                                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] max-w-[90%] text-center ${systemPillClass}`}
                                >
                                    <span className="w-1.5 h-1.5 rounded-full bg-primary-green/70 shrink-0" />
                                    <span>{msg.body}</span>
                                    <span className="opacity-65 text-[10px] shrink-0">
                                        · {formatDateTimeINR(msg.createdAt)}
                                    </span>
                                </div>
                            </div>
                        );
                    }

                    const isOutgoing = msg.senderRole === perspective;
                    const roleBadgeText =
                        msg.senderRole === "ADMIN" ? "Support Team" : "Customer";

                    return (
                        <div
                            key={msg.id}
                            className={`flex flex-col ${
                                isOutgoing ? "items-end" : "items-start"
                            }`}
                        >
                            <div
                                className={`flex items-center gap-2 mb-1 text-[11px] ${metaTextClass} ${
                                    isOutgoing ? "flex-row-reverse" : ""
                                }`}
                            >
                                <span
                                    className={`font-semibold ${
                                        isAdminTheme ? "text-text-primary" : "text-dash-text"
                                    }`}
                                >
                                    {msg.senderName}
                                </span>
                                <span
                                    className={`px-1.5 py-0.2 rounded text-[10px] font-medium border ${
                                        msg.senderRole === "ADMIN"
                                            ? "bg-primary-green/10 text-primary-green border-primary-green/25"
                                            : isAdminTheme
                                            ? "bg-panel-2 text-text-secondary border-border-muted"
                                            : "bg-dash-panel-2 text-dash-text-muted border-dash-border"
                                    }`}
                                >
                                    {roleBadgeText}
                                </span>
                                <span className="text-[10px] opacity-80">
                                    {formatDateTimeINR(msg.createdAt)}
                                </span>
                            </div>

                            <div
                                className={`max-w-[85%] sm:max-w-[78%] rounded-2xl border px-4 py-3 text-xs sm:text-[13px] leading-relaxed shadow-xs ${
                                    isOutgoing
                                        ? `${outgoingBubbleClass} rounded-tr-sm`
                                        : `${incomingBubbleClass} rounded-tl-sm`
                                }`}
                            >
                                <p className="whitespace-pre-wrap break-words">{msg.body}</p>

                                {msg.attachmentUrls && msg.attachmentUrls.length > 0 && (
                                    <div className="mt-3 flex flex-wrap gap-2">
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
                                                <span className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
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
                            </div>
                        </div>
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
