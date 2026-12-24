import type {
    InstrumentType,
    OrderSide,
    OrderStatus,
    OrderType,
    PaginationMeta,
    ProductType,
} from "@/types";

export type {
    InstrumentType,
    OrderSide,
    OrderStatus,
    OrderType,
    PaginationMeta,
    ProductType,
};

export type AdminOrderFilterStatus = 'ALL' | OrderStatus;
export type AdminOrderFilterSide = 'ALL' | OrderSide;
export type AdminOrderFilterProduct = 'ALL' | ProductType;
export type AdminOrderFilterAmo = 'ALL' | 'AMO_ONLY' | 'REGULAR_ONLY';

export interface AdminOrdersQueryDTO {
    page: number;
    limit: number;
    search?: string;
    status?: AdminOrderFilterStatus;
    side?: AdminOrderFilterSide;
    productType?: AdminOrderFilterProduct;
    isAmo?: boolean;
    startDate?: string;
    endDate?: string;
}

export interface AdminOrderListItemDTO {
    id: string;
    userId: string;
    user: {
        id: string;
        firstName: string;
        lastName: string;
        email: string;
        profileImage: string | null;
    };
    stockId: string;
    symbol: string;
    stock: {
        symbol: string;
        name: string;
        exchange: string;
    };
    side: OrderSide;
    orderType: OrderType;
    productType: ProductType;
    status: OrderStatus;
    quantity: number;
    filledQuantity: number;
    price: number | null;
    averagePrice: number | null;
    triggerPrice: number | null;
    rejectionReason: string | null;
    blockedMargin: number;
    isAmo: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface PaginatedAdminOrdersResponseDTO {
    orders: AdminOrderListItemDTO[];
    pagination: PaginationMeta & {
        totalOrders: number;
    };
}

export interface AdminOrderMetricsDTO {
    todayOrdersCount: number;
    todayTurnover: number;
    pendingAmoCount: number;
    todayExecutedCount: number;
    todayRejectedCount: number;
    todayCancelledCount: number;
}

export interface AdminOrderTradeDTO {
    id: string;
    side: OrderSide;
    productType: ProductType;
    quantity: number;
    price: number;
    tradeValue: number;
    realizedPnL: number;
    executedAt: string;
}

export interface AdminOrderDetailsDTO {
    id: string;
    userId: string;
    user: {
        id: string;
        firstName: string;
        lastName: string;
        email: string;
        mobile: string | null;
        profileImage: string | null;
        isBlocked: boolean;
        createdAt: string;
        walletBalance: number;
    };
    stockId: string;
    symbol: string;
    stock: {
        id: string;
        symbol: string;
        name: string;
        exchange: string;
        sector: string | null;
        type: string;
    };
    side: OrderSide;
    orderType: OrderType;
    productType: ProductType;
    status: OrderStatus;
    quantity: number;
    filledQuantity: number;
    price: number | null;
    averagePrice: number | null;
    triggerPrice: number | null;
    rejectionReason: string | null;
    blockedMargin: number;
    isAmo: boolean;
    createdAt: string;
    updatedAt: string;
    trades: AdminOrderTradeDTO[];
}

export interface AdminStockItem {
    id: string;
    symbol: string;
    name: string;
    exchange: string;
    sector: string | null;
    type: InstrumentType;
    feedSymbol: string | null;
    isActive: boolean;
    isTradable: boolean;
    createdAt: string;
    updatedAt: string;
    canDelete: boolean;
}

export interface AdminStockMetrics {
    totalStocks: number;
    activeStocks: number;
    tradableStocks: number;
}

export interface AdminStocksPagination extends PaginationMeta {
    totalStocks: number;
}

export interface AdminStocksData {
    stocks: AdminStockItem[];
    pagination: AdminStocksPagination;
    metrics: AdminStockMetrics;
}

export interface AdminStocksQuery {
    page?: number;
    limit?: number;
    query?: string;
    type?: "ALL" | InstrumentType;
    isActive?: boolean;
    isTradable?: boolean;
}

export interface CreateStockInput {
    symbol: string;
    name: string;
    exchange: string;
    sector?: string | null;
    type: InstrumentType;
    feedSymbol?: string | null;
    isActive: boolean;
    isTradable: boolean;
}

export interface UpdateStockInput {
    name: string;
    exchange: string;
    sector?: string | null;
    type: InstrumentType;
    feedSymbol?: string | null;
}

export interface UpdateStockStatusInput {
    isActive?: boolean;
    isTradable?: boolean;
}

export interface AdminFundsMetricsDTO {
    totalRealRevenue: number;
    todayRealRevenue: number;
    totalVirtualIssued: number;
    totalBonusGiven: number;
    bonusTransactionsCount: number;
    totalActiveWalletBalance: number;
    totalLockedMargin: number;
    successfulTopupsCount: number;
    pendingTopupsCount: number;
    pendingRealAmount: number;
    failedTopupsCount: number;
    successRatePercentage: number;
}

export type AdminPaymentStatus = "PENDING" | "SUCCESS" | "FAILED";
export type AdminPaymentFilterStatus = "ALL" | AdminPaymentStatus;

export interface AdminFundsUserDTO {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    profileImage: string | null;
}

export interface AdminPaymentListItemDTO {
    id: string;
    userId: string;
    orderId: string;
    paymentId: string | null;
    realAmount: number;
    virtualAmount: number;
    status: AdminPaymentStatus;
    auditRemark?: string | null;
    createdAt: string;
    updatedAt: string;
    user: AdminFundsUserDTO;
}

export interface AdminPaymentsQueryDTO {
    page?: number;
    limit?: number;
    search?: string;
    status?: AdminPaymentStatus;
    startDate?: string;
    endDate?: string;
}

export interface PaginatedAdminPaymentsResponseDTO {
    payments: AdminPaymentListItemDTO[];
    pagination: PaginationMeta & {
        totalPayments?: number;
        total?: number;
    };
    summary?: {
        totalRevenue: number;
    };
}

export type AdminReconcileOutcome =
    | "RECONCILED_SUCCESS"
    | "MARKED_FAILED"
    | "STILL_PENDING"
    | "ALREADY_SETTLED";

export interface AdminReconcilePaymentResponseDTO {
    id: string;
    orderId: string;
    paymentId: string | null;
    status: AdminPaymentStatus;
    outcome: AdminReconcileOutcome;
    message: string;
}

export type AdminWalletStatus = "ACTIVE" | "FROZEN" | "SUSPENDED";
export type AdminWalletFilterStatus = "ALL" | AdminWalletStatus;

export interface AdminWalletListItemDTO {
    id: string;
    userId: string;
    balance: number;
    usedMargin: number;
    availableMargin: number;
    totalVirtualBought: number;
    totalRealSpent: number;
    status: AdminWalletStatus;
    createdAt: string;
    updatedAt: string;
    user: AdminFundsUserDTO;
}

export interface AdminWalletsQueryDTO {
    page?: number;
    limit?: number;
    search?: string;
    status?: AdminWalletStatus;
}

export interface PaginatedAdminWalletsResponseDTO {
    wallets: AdminWalletListItemDTO[];
    pagination: PaginationMeta & {
        totalWallets?: number;
        total?: number;
    };
}

export type AdminFundsTab = "PAYMENTS" | "WALLETS" | "CURRENCY_RATE";

export interface AdminCurrencyRateActorDTO {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
}

export interface AdminCurrencyRateHistoryItemDTO {
    id: string;
    previousRate: number;
    newRate: number;
    reason: string | null;
    updatedBy: AdminCurrencyRateActorDTO | null;
    createdAt: string;
}

export interface AdminCurrencyRateResponseDTO {
    currentRate: number;
    defaultRate: number;
    isCustomized: boolean;
    updatedAt: string | null;
    updatedBy: AdminCurrencyRateActorDTO | null;
    history: AdminCurrencyRateHistoryItemDTO[];
    pagination: PaginationMeta & {
        total: number;
    };
}

export interface UpdateCurrencyRateInputDTO {
    rate: number;
    reason?: string;
}

export interface UpdateCurrencyRateResponseDTO {
    currentRate: number;
    defaultRate: number;
    isCustomized: boolean;
    updatedAt: string | null;
    updatedBy: AdminCurrencyRateActorDTO | null;
    historyEntry: AdminCurrencyRateHistoryItemDTO;
}

export type AdminDashboardRange = "7d" | "30d" | "12m";

export interface AdminDashboardKPIsDTO {
    totalUsers: number;
    newUsersThisWeek: number;
    dauCount: number;
    dauPercentage: number;
    blockedUsersCount: number;
    totalRealRevenue: number;
    todayRealRevenue: number;
    successfulTopupsCount: number;
    paymentSuccessRate: number;
    totalTradesCount: number;
    todayTradesCount: number;
    totalTurnover: number;
    orderFillRate: number;
    totalLockedMargin: number;
    openPositionsCount: number;
    misOpenPositionsCount: number;
    cncOpenPositionsCount: number;
}

export interface AdminDashboardTrendPointDTO {
    dateKey: string;
    label: string;
    tradesCount: number;
    turnover: number;
    realRevenue: number;
}

export interface AdminDashboardAlertsDTO {
    pendingPaymentsCount: number;
    pendingPaymentsAmount: number;
    restrictedWalletsCount: number;
    frozenWalletsCount: number;
    suspendedWalletsCount: number;
    pendingAmoOrdersCount: number;
    haltedStocksCount: number;
}

export interface AdminDashboardConcentratedSymbolDTO {
    symbol: string;
    companyName: string;
    misPositionsCount: number;
    cncHoldingsCount: number;
    totalQuantity: number;
    blockedMargin: number;
}

export interface AdminDashboardRecentOrderDTO {
    id: string;
    symbol: string;
    side: string;
    productType: string;
    orderType: string;
    quantity: number;
    price: number;
    status: string;
    createdAt: string;
    userId: string;
    userName: string;
}

export interface AdminDashboardRecentTopupDTO {
    id: string;
    realAmount: number;
    virtualAmount: number;
    status: string;
    createdAt: string;
    userId: string;
    userName: string;
}

export interface AdminDashboardDTO {
    range: AdminDashboardRange;
    kpis: AdminDashboardKPIsDTO;
    trends: AdminDashboardTrendPointDTO[];
    alerts: AdminDashboardAlertsDTO;
    topConcentratedSymbols: AdminDashboardConcentratedSymbolDTO[];
    recentOrders: AdminDashboardRecentOrderDTO[];
    recentTopups: AdminDashboardRecentTopupDTO[];
}



