export type OrderSide = "BUY" | "SELL";
export type OrderType = "MARKET" | "LIMIT" | "SL" | "SL_M";
export type ProductType = "CNC" | "MIS";
export type OrderStatus = "PENDING" | "EXECUTED" | "CANCELLED" | "REJECTED";
export type PositionSide = "LONG" | "SHORT";
export type InstrumentType = "EQUITY" | "INDEX";

export interface PaginationMeta {
    page: number;
    limit: number;
    totalPages: number;
}

export interface ApiSuccessResponse<T> {
    success: boolean;
    message: string;
    data: T;
}
