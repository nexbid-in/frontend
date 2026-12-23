export type PriceAlertCondition = "ABOVE" | "BELOW" | "CROSSING";

export type PriceAlertStatus = "ACTIVE" | "TRIGGERED" | "DISABLED";

export interface PriceAlertDTO {
    id: string;
    symbol: string;
    exchange: string;
    stockId?: string | null;
    stockName?: string | null;
    condition: PriceAlertCondition;
    targetPrice: number;
    note: string | null;
    status: PriceAlertStatus;
    triggeredPrice: number | null;
    triggeredAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface GetPriceAlertsResponseDTO {
    alerts: PriceAlertDTO[];
}

export interface PriceAlertResponseDTO {
    alert: PriceAlertDTO;
}

export interface DeletePriceAlertResponseDTO {
    deletedId: string;
}

export interface CreatePriceAlertDTO {
    symbol: string;
    exchange?: string;
    condition: PriceAlertCondition;
    targetPrice: number;
    note?: string;
}

export interface UpdatePriceAlertDTO {
    condition?: PriceAlertCondition;
    targetPrice?: number;
    note?: string | null;
    status?: PriceAlertStatus;
}
