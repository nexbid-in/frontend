export type JournalMood =
    | "DISCIPLINED"
    | "CONFIDENT"
    | "NEUTRAL"
    | "ANXIOUS"
    | "FOMO"
    | "GREEDY"
    | "REVENGE";

export type JournalTagCategory = "STRATEGY" | "MISTAKE" | "GENERAL";

export interface JournalTag {
    id: string;
    name: string;
    category: JournalTagCategory;
    color: string;
    createdAt?: string;
}

export interface DayTradeSummary {
    id: string;
    orderId: string;
    symbol: string;
    side: "BUY" | "SELL";
    productType: "CNC" | "MIS";
    quantity: number;
    price: number;
    tradeValue: number;
    realizedPnL: number;
    totalCharges: number;
    netPnL: number;
    executedAt: string;
}

export interface JournalNote {
    id: string;
    userId: string;
    tradeDate: string;
    title: string;
    content: string;
    mood: JournalMood | null;
    rating: number | null;
    trades: DayTradeSummary[];
    tags: Array<{
        id: string;
        name: string;
        category: JournalTagCategory;
        color: string;
    }>;
    createdAt: string;
    updatedAt: string;
}

export interface JournalCalendarSummary {
    netPnL: number;
    grossPnL: number;
    totalTrades: number;
    greenDays: number;
    redDays: number;
    totalNotes: number;
}

export interface JournalCalendarDay {
    date: string;
    grossPnL: number;
    netPnL: number;
    tradesCount: number;
    notesCount: number;
}

export interface JournalCalendarResponse {
    from: string;
    to: string;
    summary: JournalCalendarSummary;
    days: JournalCalendarDay[];
}

export interface JournalDayDetailSummary {
    grossPnL: number;
    netPnL: number;
    totalCharges: number;
    tradesCount: number;
    notesCount: number;
}

export interface JournalDayDetailResponse {
    date: string;
    summary: JournalDayDetailSummary;
    trades: DayTradeSummary[];
    notes: JournalNote[];
}

export interface CreateJournalNoteInput {
    tradeDate: string;
    title: string;
    content: string;
    mood?: JournalMood | null;
    rating?: number | null;
    tradeIds?: string[];
    tagIds?: string[];
}

export type UpdateJournalNoteInput = Partial<CreateJournalNoteInput>;

export interface CreateJournalTagInput {
    name: string;
    category: JournalTagCategory;
    color: string;
}
