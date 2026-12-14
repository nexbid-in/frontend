export type TicketCategory =
    | "PAYMENTS_AND_WALLET"
    | "ORDERS_AND_TRADING"
    | "PORTFOLIO_AND_CHARGES"
    | "ACCOUNT_AND_SECURITY"
    | "BUG_OR_GENERAL";

export type TicketPriority = "LOW" | "MEDIUM" | "HIGH";

export type TicketStatus =
    | "OPEN"
    | "IN_PROGRESS"
    | "WAITING_ON_USER"
    | "RESOLVED"
    | "CLOSED";

export type TicketSenderRole = "USER" | "ADMIN" | "SYSTEM";

export type TicketReplyNextStatus = "IN_PROGRESS" | "WAITING_ON_USER" | "RESOLVED";

export interface TicketUploadSignatureDTO {
    signature: string;
    timestamp: number;
    apiKey: string;
    cloudName: string;
    folder: string;
}

export interface TicketPagination {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface SupportTicketSummaryDTO {
    id: string;
    ticketNumber: string;
    category: TicketCategory;
    priority: TicketPriority;
    status: TicketStatus;
    subject: string;
    relatedOrderId: string | null;
    relatedPaymentOrderId: string | null;
    lastMessageAt: string;
    lastMessageBy: TicketSenderRole;
    resolvedAt: string | null;
    closedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface TicketMessageResponseDTO {
    id: string;
    ticketId: string;
    senderId: string | null;
    senderName: string;
    senderRole: TicketSenderRole;
    body: string;
    attachmentUrls: string[];
    createdAt: string;
}

export interface TicketRelatedOrderDTO {
    id: string;
    symbol: string;
    side: string;
    orderType: string;
    productType: string;
    status: string;
    quantity: number;
    price: number | null;
    averagePrice: number | null;
    rejectionReason: string | null;
    createdAt: string;
}

export interface TicketRelatedPaymentOrderDTO {
    id: string;
    orderId: string;
    paymentId: string | null;
    realAmount: number;
    virtualAmount: number;
    status: string;
    auditRemark: string | null;
    createdAt: string;
}

export interface UserTicketDetailResponseDTO extends SupportTicketSummaryDTO {
    messages: TicketMessageResponseDTO[];
    relatedOrder: TicketRelatedOrderDTO | null;
    relatedPaymentOrder: TicketRelatedPaymentOrderDTO | null;
}

export interface CreateTicketRequestDTO {
    category: TicketCategory;
    priority?: TicketPriority;
    subject: string;
    description: string;
    relatedOrderId?: string;
    relatedPaymentOrderId?: string;
    attachmentUrls?: string[];
}

export interface CreateTicketMessageRequestDTO {
    body: string;
    attachmentUrls?: string[];
}

export interface UserTicketsQueryParams {
    page?: number;
    limit?: number;
    status?: TicketStatus | "ALL";
    category?: TicketCategory | "ALL";
    search?: string;
}

export interface UserTicketsListResponseDTO {
    tickets: SupportTicketSummaryDTO[];
    pagination: TicketPagination;
}

export interface AdminTicketMetricsDTO {
    openCount: number;
    inProgressCount: number;
    waitingOnUserCount: number;
    resolvedCount: number;
    closedCount: number;
    awaitingAdminReplyCount: number;
}

export interface AdminTicketUserSummaryDTO {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    profileImage: string | null;
}

export interface AdminTicketQueueItemDTO extends SupportTicketSummaryDTO {
    user: AdminTicketUserSummaryDTO;
}

export interface AdminTicketUserSnapshotDTO extends AdminTicketUserSummaryDTO {
    isBlocked: boolean;
    walletBalance: number;
    walletStatus: "ACTIVE" | "FROZEN" | "SUSPENDED" | string;
}

export interface AdminTicketDetailResponseDTO extends SupportTicketSummaryDTO {
    messages: TicketMessageResponseDTO[];
    relatedOrder: TicketRelatedOrderDTO | null;
    relatedPaymentOrder: TicketRelatedPaymentOrderDTO | null;
    user: AdminTicketUserSnapshotDTO;
}

export interface AdminTicketsQueryParams {
    page?: number;
    limit?: number;
    status?: TicketStatus | "ALL";
    category?: TicketCategory | "ALL";
    priority?: TicketPriority | "ALL";
    awaitingAdminReply?: boolean;
    search?: string;
}

export interface AdminTicketsListResponseDTO {
    tickets: AdminTicketQueueItemDTO[];
    pagination: TicketPagination;
}

export interface AdminReplyMessageRequestDTO {
    body: string;
    attachmentUrls?: string[];
    nextStatus?: TicketReplyNextStatus;
}

export interface AdminUpdateTicketStatusRequestDTO {
    status?: TicketStatus;
    priority?: TicketPriority;
}
