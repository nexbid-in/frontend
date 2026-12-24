import { formatDateForInput } from "@/utils";
import type {
    CommunityLastMessagePreview,
    CommunityMessageDTO,
    CommunityReactionDTO,
    CommunityUserSummaryDTO,
} from "../types";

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

/**
 * Inserts text at the active cursor/selection range in a textarea,
 * respecting `maxLength` and returning the updated string and cursor index.
 */
export function insertTextAtCursor(
    currentValue: string,
    insertion: string,
    selectionStart: number | null | undefined,
    selectionEnd: number | null | undefined,
    maxLength: number
): { nextValue: string; nextCursor: number } {
    const start =
        typeof selectionStart === "number" ? selectionStart : currentValue.length;
    const end = typeof selectionEnd === "number" ? selectionEnd : start;

    const before = currentValue.slice(0, start);
    const after = currentValue.slice(end);
    const nextValue = `${before}${insertion}${after}`;

    if (nextValue.length > maxLength) {
        return { nextValue: currentValue, nextCursor: end };
    }

    return {
        nextValue,
        nextCursor: start + insertion.length,
    };
}

const EMOJI_CLUSTER_REGEX =
    /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|\u{1F3FB}|\u{1F3FC}|\u{1F3FD}|\u{1F3FE}|\u{1F3FF})*/gu;

/**
 * Returns the number of emojis if `text` contains only emojis (and whitespace),
 * or `0` if it contains any non-emoji characters. Used for WhatsApp-style jumbo emojis.
 */
export function getEmojiOnlyCount(text?: string | null): number {
    const trimmed = text?.trim();
    if (!trimmed) {
        return 0;
    }
    const withoutEmojis = trimmed.replace(EMOJI_CLUSTER_REGEX, "").trim();
    if (withoutEmojis.length > 0) {
        return 0;
    }
    return trimmed.match(EMOJI_CLUSTER_REGEX)?.length ?? 0;
}

/**
 * Splits message text into plain-text and emoji-cluster segments so inline
 * emojis can be rendered slightly larger alongside regular text (WhatsApp style).
 */
export function splitTextWithEmojis(
    text: string
): Array<{ value: string; isEmoji: boolean }> {
    const segments: Array<{ value: string; isEmoji: boolean }> = [];
    let lastIndex = 0;

    for (const match of text.matchAll(EMOJI_CLUSTER_REGEX)) {
        const index = match.index ?? 0;
        if (index > lastIndex) {
            segments.push({
                value: text.slice(lastIndex, index),
                isEmoji: false,
            });
        }
        segments.push({
            value: match[0],
            isEmoji: true,
        });
        lastIndex = index + match[0].length;
    }

    if (lastIndex < text.length) {
        segments.push({
            value: text.slice(lastIndex),
            isEmoji: false,
        });
    }

    return segments;
}
