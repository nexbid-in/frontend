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

