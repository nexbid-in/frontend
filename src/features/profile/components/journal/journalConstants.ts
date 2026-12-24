import type { JournalMood, JournalTagCategory } from "../../types/journal";

export interface MoodMeta {
    value: JournalMood;
    label: string;
    badgeClass: string;
    dotClass: string;
}

export const JOURNAL_MOODS: readonly MoodMeta[] = [
    {
        value: "DISCIPLINED",
        label: "Disciplined",
        badgeClass: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
        dotClass: "bg-emerald-400",
    },
    {
        value: "CONFIDENT",
        label: "Confident",
        badgeClass: "bg-teal-500/15 text-teal-400 border-teal-500/30",
        dotClass: "bg-teal-400",
    },
    {
        value: "NEUTRAL",
        label: "Neutral",
        badgeClass: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
        dotClass: "bg-zinc-400",
    },
    {
        value: "ANXIOUS",
        label: "Anxious",
        badgeClass: "bg-amber-500/15 text-amber-400 border-amber-500/30",
        dotClass: "bg-amber-400",
    },
    {
        value: "FOMO",
        label: "FOMO",
        badgeClass: "bg-orange-500/15 text-orange-400 border-orange-500/30",
        dotClass: "bg-orange-400",
    },
    {
        value: "GREEDY",
        label: "Greedy",
        badgeClass: "bg-fuchsia-500/15 text-fuchsia-400 border-fuchsia-500/30",
        dotClass: "bg-fuchsia-400",
    },
    {
        value: "REVENGE",
        label: "Revenge",
        badgeClass: "bg-rose-500/15 text-rose-400 border-rose-500/30",
        dotClass: "bg-rose-400",
    },
] as const;

export const MOOD_META_MAP: Record<JournalMood, MoodMeta> = JOURNAL_MOODS.reduce(
    (acc, item) => {
        acc[item.value] = item;
        return acc;
    },
    {} as Record<JournalMood, MoodMeta>
);

export const TAG_CATEGORIES: ReadonlyArray<{
    value: JournalTagCategory;
    label: string;
    pillClass: string;
}> = [
    {
        value: "STRATEGY",
        label: "Strategy",
        pillClass: "bg-emerald-500/10 text-emerald-400 border-emerald-500/25",
    },
    {
        value: "MISTAKE",
        label: "Mistake",
        pillClass: "bg-rose-500/10 text-rose-400 border-rose-500/25",
    },
    {
        value: "GENERAL",
        label: "General",
        pillClass: "bg-blue-500/10 text-blue-400 border-blue-500/25",
    },
] as const;

export const TAG_COLOR_PRESETS = [
    "#10B981",
    "#3B82F6",
    "#8B5CF6",
    "#F59E0B",
    "#EF4444",
    "#EC4899",
    "#14B8A6",
    "#6366F1",
] as const;

export const MONTH_NAMES = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
] as const;

/**
 * Returns today's calendar date in IST (`YYYY-MM-DD`).
 */
export function getTodayIstDateStr(): string {
    const now = new Date();
    const istOffsetMs = 330 * 60 * 1000;
    const istDate = new Date(now.getTime() + (istOffsetMs + now.getTimezoneOffset() * 60 * 1000));
    const y = istDate.getFullYear();
    const m = String(istDate.getMonth() + 1).padStart(2, "0");
    const d = String(istDate.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

export function getMonthBounds(year: number, monthIndex: number): { from: string; to: string } {
    const monthStr = String(monthIndex + 1).padStart(2, "0");
    const lastDay = new Date(year, monthIndex + 1, 0).getDate();
    return {
        from: `${year}-${monthStr}-01`,
        to: `${year}-${monthStr}-${String(lastDay).padStart(2, "0")}`,
    };
}

export function formatOrderTypeLabel(orderType: string): string {
    return orderType === "SL_M" ? "SL-M" : orderType;
}
