import type {
    AdminDashboardRange,
    AdminOrdersQueryDTO,
    AdminPaymentsQueryDTO,
    AdminStocksQuery,
    AdminWalletsQueryDTO,
} from "@/features/admin";
import type { PnlStatementQueryParams, TradebookQueryParams } from "@/features/trading";
import type {
    AdminTicketsQueryParams,
    UserTicketsQueryParams,
} from "@/features/tickets";

export const QUERY_KEYS = {
    wallet: {
        all: ["wallet"],
        overview: () => ["wallet", "overview"],
        statement: (params: { page: number; limit?: number; type?: string; search?: string }) => [
            "wallet",
            "statement",
            params,
        ],
        topupHistory: (params: { page: number; limit?: number; status?: string; search?: string }) => [
            "wallet",
            "topup-history",
            params,
        ],
    },
    admin: {
        all: ["admin"],
        dashboard: (range: AdminDashboardRange) => ["admin", "dashboard", range],
        users: (params: { page: number; limit: number; search: string; status: string }) => [
            "admin",
            "users",
            params,
        ],
        orders: (params: AdminOrdersQueryDTO) => [
            "admin",
            "orders",
            params,
        ],
        orderMetrics: () => ["admin", "orders", "metrics"],
        orderDetails: (orderId: string) => ["admin", "orders", "details", orderId],
        stocks: (params: AdminStocksQuery) => [
            "admin",
            "stocks",
            params,
        ],
        fundsMetrics: () => ["admin", "funds", "metrics"],
        fundsPayments: (params: AdminPaymentsQueryDTO) => [
            "admin",
            "funds",
            "payments",
            params,
        ],
        fundsWallets: (params: AdminWalletsQueryDTO) => [
            "admin",
            "funds",
            "wallets",
            params,
        ],
        fundsCurrencyRate: (params: { page: number; limit: number }) => [
            "admin",
            "funds",
            "currency-rate",
            params,
        ],
        broadcasts: (params: { page: number; limit: number; severity?: string; search?: string }) => [
            "admin",
            "broadcasts",
            params,
        ],
        ticketMetrics: () => ["admin", "tickets", "metrics"] as const,
        ticketQueues: () => ["admin", "tickets", "queue"] as const,
        ticketQueue: (params: AdminTicketsQueryParams) => [
            "admin",
            "tickets",
            "queue",
            params,
        ],
        ticketDetail: (ticketId: string) => ["admin", "tickets", "detail", ticketId],
        communityChannels: () => ["admin", "community", "channels"] as const,
        communityReportsAll: () => ["admin", "community", "reports"] as const,
        communityReports: (params: { page: number; limit: number; status?: string; reason?: string }) => [
            "admin",
            "community",
            "reports",
            params,
        ],
        communityChannelMessages: (channelId: string) => [
            "admin",
            "community",
            "channel-messages",
            channelId,
        ],
    },
    community: {
        all: ["community"] as const,
        channels: () => ["community", "channels"] as const,
        messages: (channelId: string) => ["community", "messages", channelId] as const,
    },
    tickets: {
        lists: () => ["tickets", "list"] as const,
        list: (params: UserTicketsQueryParams) => ["tickets", "list", params],
        detail: (ticketId: string) => ["tickets", "detail", ticketId],
        contextOrders: () => ["tickets", "context", "orders"] as const,
        contextTopups: () => ["tickets", "context", "topups"] as const,
    },
    profile: {
        details: () => ["profile"],
    },
    watchlist: {
        all: ["watchlist"],
        user: () => ["watchlist", "user"],
    },
    alerts: {
        all: ["alerts"] as const,
        list: (symbol?: string) =>
            symbol
                ? (["alerts", "list", symbol.toUpperCase()] as const)
                : (["alerts", "list"] as const),
    },
    stocks: {
        all: ["stocks"],
        search: (param?: string | { query?: string; type?: string }) => [
            "stocks",
            "search",
            typeof param === "object" ? param : { query: param ?? "" },
        ],
        infinite: (params?: { query?: string; type?: string }) => [
            "stocks",
            "infinite",
            params ?? {},
        ],
    },
    market: {
        all: ["market"],
        overview: (symbol: string) => ["market", "overview", symbol],
    },
    orders: {
        all: ["orders"],
        list: (status?: string) => ["orders", "list", status ?? "ALL"],
        marketStatus: () => ["orders", "market-status"],
    },
    portfolio: {
        all: ["portfolio"],
        positions: (filter?: "OPEN" | "ALL" | "CLOSED") => ["portfolio", "positions", filter ?? "ALL"],
        holdings: () => ["portfolio", "holdings"],
        pnl: (params?: PnlStatementQueryParams) => ["portfolio", "pnl", params ?? {}],
        tradebook: (params?: TradebookQueryParams) => ["portfolio", "tradebook", params ?? {}],
    },
    dashboard: {
        all: ["dashboard"],
        overview: () => ["dashboard", "overview"],
    },
    journal: {
        all: ["journal"],
        calendar: (params?: { from?: string; to?: string }) => [
            "journal",
            "calendar",
            params ?? {},
        ],
        day: (date: string) => ["journal", "day", date],
        tags: () => ["journal", "tags"],
    },
    notifications: {
        all: ["notifications"],
        list: (unreadOnly: boolean) => ["notifications", "list", { unreadOnly }],
        unreadCount: () => ["notifications", "unread-count"],
    },
};
