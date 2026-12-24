export type NotificationType =
    | "ORDER_EXECUTED"
    | "ORDER_REJECTED"
    | "ORDER_CANCELLED"
    | "AMO_DISPATCHED"
    | "AUTO_SQUARE_OFF"
    | "EOD_ORDER_EXPIRED"
    | "PAYMENT_SUCCESS"
    | "PAYMENT_FAILED"
    | "WALLET_STATUS_CHANGED"
    | "ACCOUNT_STATUS_CHANGED"
    | "INSTRUMENT_LISTED"
    | "INSTRUMENT_STATUS_CHANGED"
    | "SYSTEM_ANNOUNCEMENT"
    | "TICKET_CREATED"
    | "TICKET_REPLIED"
    | "TICKET_STATUS_CHANGED"
    | "PRICE_ALERT_TRIGGERED";

export type NotificationSeverity = "INFO" | "SUCCESS" | "WARNING" | "CRITICAL";

export interface NotificationItem {
    id: string;
    isGlobal: boolean;
    type: NotificationType;
    severity: NotificationSeverity;
    title: string;
    message: string;
    isRead: boolean;
    readAt: string | null;
    metadata: Record<string, unknown> | null;
    createdAt: string;
}

export interface NotificationPagination {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface NotificationsListResponseDTO {
    notifications: NotificationItem[];
    unreadCount: number;
    pagination: NotificationPagination;
}

export interface UnreadCountResponseDTO {
    unreadCount: number;
}

export interface MarkAllReadResponseDTO {
    markedCount: number;
}

export interface BroadcastNotificationRequestDTO {
    title: string;
    message: string;
    severity?: NotificationSeverity;
    metadata?: Record<string, unknown>;
}

export interface GetNotificationsParams {
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
}

export interface GetBroadcastsParams {
    page?: number;
    limit?: number;
    severity?: NotificationSeverity | "ALL";
    search?: string;
}

export interface AdminBroadcastsResponseDTO {
    broadcasts: NotificationItem[];
    pagination: NotificationPagination;
}

export interface SupportTicketUpdatedEvent {
    event: "CREATED" | "REPLIED" | "STATUS_UPDATED";
    ticketId: string;
    ticketNumber: string;
    status: string;
    priority: string;
    lastMessageBy: string;
    lastMessageAt: string;
    messageId?: string;
}

export type NotificationWsServerMessage =
    | { type: "CONNECTED"; data: { timestamp: number } }
    | { type: "PONG"; data: { timestamp: number } }
    | { type: "NOTIFICATION"; data: NotificationItem }
    | { type: "SUPPORT_TICKET_UPDATED"; data: SupportTicketUpdatedEvent };
