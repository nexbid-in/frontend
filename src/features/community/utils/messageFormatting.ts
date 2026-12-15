import { formatDateForInput } from "@/utils";
import type {
    CommunityLastMessagePreview,
    CommunityMessageDTO,
    CommunityReactionDTO,
    CommunityUserSummaryDTO,
} from "../types";

export const SYMBOL_TOKEN_REGEX = /(^|\s)([$#][A-Za-z][A-Za-z0-9._-]{0,19})\b/g;

export function formatUserDisplayName(
    user?: Partial<CommunityUserSummaryDTO> | null
): string {
    if (!user) return "Trader";
    const first = user.firstName?.trim() || "";
    const last =
        user.lastName && user.lastName !== "undefined" ? user.lastName.trim() : "";
    return `${first} ${last}`.trim() || "Trader";
}

/**
 * Extracts unique uppercase stock ticker symbols tagged with `$SYMBOL` or `#SYMBOL`.
 */
export function extractMentionedSymbols(text: string): string[] {
    if (!text) return [];
    const found = new Set<string>();
    const regex = /(?:^|\s)[$#]([A-Za-z][A-Za-z0-9._-]{0,19})\b/g;
    let match: RegExpExecArray | null = regex.exec(text);
    while (match !== null) {
        const sym = match[1]?.toUpperCase();
        if (sym) {
            found.add(sym);
        }
        match = regex.exec(text);
    }
    return Array.from(found);
}

/**
 * Resolves a human-readable channel preview string whether the backend sends
 * a plain string or a structured preview object.
 */
export function formatChannelPreview(preview: CommunityLastMessagePreview | undefined): string {
    if (!preview) return "No messages yet";
    if (typeof preview === "string") {
        return preview.trim() || "No messages yet";
    }
    const body = preview.body?.trim();
    if (!body) return "No messages yet";
    if (preview.senderName) {
        return `${preview.senderName}: ${body}`;
    }
    return body;
}

export function getLocalDateKey(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return formatDateForInput(d);
}

export function formatCommunityDateDivider(iso: string): string {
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

export function formatCommunityTime(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
}

export function deduplicateAndSortMessages(
    messages: CommunityMessageDTO[]
): CommunityMessageDTO[] {
    const map = new Map<string, CommunityMessageDTO>();
    for (const msg of messages) {
        map.set(msg.id, msg);
    }
    return Array.from(map.values()).sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
}

/**
 * Merges incoming WebSocket reaction payloads without clobbering the current
 * user's `reactedByMe` state when broadcasts omit per-user flags.
 */
export function mergeReactions(
    existing: CommunityReactionDTO[],
    incoming: CommunityReactionDTO[],
    currentUserId?: string,
    actorId?: string
): CommunityReactionDTO[] {
    const existingMap = new Map(existing.map((r) => [r.emoji, r]));

    return incoming.map((item) => {
        if (Array.isArray(item.userIds) && currentUserId) {
            return {
                ...item,
                reactedByMe: item.userIds.includes(currentUserId),
            };
        }
        if (actorId && currentUserId && actorId !== currentUserId) {
            const prev = existingMap.get(item.emoji);
            return {
                ...item,
                reactedByMe: prev?.reactedByMe ?? false,
            };
        }
        return item;
    });
}
