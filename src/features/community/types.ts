import type { CloudinaryUploadSignature } from "@/utils";
import type { PaginationMeta } from "@/types";

export type CommunityChannelType = "PUBLIC" | "ANNOUNCEMENT" | string;
export type CommunityMessageType = "TEXT" | "SYSTEM";
export type CommunityReportReason =
    | "SPAM"
    | "ABUSE"
    | "SCAM_OR_PUMP"
    | "FINANCIAL_ADVICE_SPAM"
    | "OTHER";
export type CommunityReportStatus = "PENDING" | "REVIEWED" | "DISMISSED";
export type CommunityModerationAction = "MUTE" | "UNMUTE" | "BAN" | "UNBAN";

export interface CommunityUserSummaryDTO {
    id: string;
    firstName: string;
    lastName: string;
    profileImage?: string | null;
    role: string;
}

export interface CommunityLastMessagePreviewObj {
    id?: string;
    body?: string;
    senderName?: string;
    type?: CommunityMessageType;
    createdAt?: string;
}

export type CommunityLastMessagePreview = string | CommunityLastMessagePreviewObj | null;

export interface CommunityChannelDTO {
    id: string;
    slug: string;
    name: string;
    description?: string | null;
    type: CommunityChannelType;
    sortOrder: number;
    isReadOnly: boolean;
    isArchived?: boolean;
    isJoined: boolean;
    joinedAt: string | null;
    memberCount: number;
    unreadCount: number;
    lastMessagePreview?: CommunityLastMessagePreview;
    lastMessageAt?: string | null;
    lastMessageId?: string | null;
}

export type CommunityChannelSummaryDTO = CommunityChannelDTO;

export interface ChannelMembershipResponseDTO {
    channelId: string;
    isJoined: boolean;
    joinedAt: string | null;
    memberCount: number;
}

export interface CommunityModerationStateDTO {
    isBanned: boolean;
    isMuted: boolean;
    mutedUntil?: string | null;
    bannedAt?: string | null;
    reason?: string | null;
}

export interface GetCommunityChannelsResponseDTO {
    channels: CommunityChannelDTO[];
    onlineUsersCount: number;
    moderation: CommunityModerationStateDTO;
    disclaimer: string;
}

export interface CommunityReactionDTO {
    emoji: string;
    count: number;
    reactedByMe: boolean;
    userIds?: string[];
}

export interface CommunityParentMessageDTO {
    id: string;
    body: string;
    isDeleted?: boolean;
    type?: CommunityMessageType;
    senderId?: string;
    senderName?: string;
    sender?: CommunityUserSummaryDTO | null;
}

export interface CommunityMessageDTO {
    id: string;
    channelId: string;
    senderId?: string;
    sender: CommunityUserSummaryDTO;
    type: CommunityMessageType;
    body: string;
    attachmentUrls: string[];
    parentMessageId?: string | null;
    parentMessage?: CommunityParentMessageDTO | null;
    reactions: CommunityReactionDTO[];
    isPinned: boolean;
    pinnedAt?: string | null;
    isDeleted: boolean;
    editedAt?: string | null;
    createdAt: string;
    updatedAt?: string;
}

export interface GetChannelMessagesResponseDTO {
    channel: CommunityChannelDTO;
    messages: CommunityMessageDTO[];
    pinnedMessages: CommunityMessageDTO[];
    hasMore: boolean;
    nextCursor: string | null;
    channelOnlineCount: number;
}

export interface SendMessageRequestDTO {
    body?: string;
    parentMessageId?: string | null;
    attachmentUrls?: string[];
}

export interface EditMessageRequestDTO {
    body: string;
}

export interface ToggleReactionRequestDTO {
    emoji: string;
}

export interface ToggleReactionResponseDTO {
    messageId: string;
    reactions: CommunityReactionDTO[];
}

export interface ReportMessageRequestDTO {
    reason: CommunityReportReason;
    details?: string;
}

export type CommunityUploadSignatureDTO = CloudinaryUploadSignature;

// WebSocket Client Actions
export type CommunityWsClientAction =
    | { action: "JOIN_CHANNEL"; channelId: string }
    | { action: "LEAVE_CHANNEL"; channelId: string }
    | { action: "TYPING_START"; channelId: string }
    | { action: "TYPING_STOP"; channelId: string }
    | { action: "ping" };

// WebSocket Server Events
export interface CommunityWsPresenceData {
    onlineUsersCount: number;
}

export interface CommunityWsChannelPresenceData {
    channelId: string;
    channelOnlineCount: number;
    onlineUsersCount: number;
}

export interface CommunityWsChannelMembershipUpdatedData {
    channelId: string;
    memberCount: number;
}

export interface CommunityWsChannelActivityData {
    channelId: string;
    lastMessagePreview?: CommunityLastMessagePreview;
    lastMessageAt?: string;
    lastMessageId?: string;
    messageId?: string;
    bodyPreview?: string;
    senderName?: string;
    createdAt?: string;
    unreadDelta?: number;
    senderId?: string;
}

export interface CommunityWsMessageDeletedData {
    channelId: string;
    messageId: string;
}

export interface CommunityWsMessagePinnedData {
    channelId: string;
    messageId?: string;
    id?: string;
    isPinned: boolean;
    message?: CommunityMessageDTO;
    pinnedMessages?: CommunityMessageDTO[];
}

export interface CommunityWsReactionUpdatedData {
    channelId?: string;
    messageId: string;
    reactions: CommunityReactionDTO[];
    actorId?: string;
    userId?: string;
}

export interface CommunityWsTypingData {
    channelId: string;
    userId: string;
    userName?: string;
    firstName?: string;
    lastName?: string;
    isTyping: boolean;
}

export type CommunityWsServerMessage =
    | { type: "CONNECTED"; data: CommunityWsPresenceData }
    | { type: "PONG"; data?: { timestamp?: number } }
    | { type: "PRESENCE_UPDATE"; data: CommunityWsPresenceData }
    | { type: "CHANNEL_PRESENCE_UPDATE"; data: CommunityWsChannelPresenceData }
    | { type: "CHANNEL_MEMBERSHIP_UPDATED"; data: CommunityWsChannelMembershipUpdatedData }
    | { type: "CHANNEL_ACTIVITY"; data: CommunityWsChannelActivityData }
    | { type: "CHANNEL_UPDATED"; data: CommunityChannelDTO | { channel: CommunityChannelDTO } }
    | { type: "MESSAGE_CREATED"; data: CommunityMessageDTO | { message: CommunityMessageDTO } }
    | { type: "MESSAGE_UPDATED"; data: CommunityMessageDTO | { message: CommunityMessageDTO } }
    | { type: "MESSAGE_DELETED"; data: CommunityWsMessageDeletedData }
    | { type: "MESSAGE_PINNED"; data: CommunityWsMessagePinnedData }
    | { type: "REACTION_UPDATED"; data: CommunityWsReactionUpdatedData }
    | { type: "TYPING"; data: CommunityWsTypingData }
    | { type: "MODERATION_UPDATED"; data: CommunityModerationStateDTO };

// Admin Governance DTOs
export interface AdminCreateChannelRequestDTO {
    slug: string;
    name: string;
    description: string;
    type: CommunityChannelType;
    sortOrder?: number;
}

export interface AdminUpdateChannelRequestDTO {
    name?: string;
    description?: string;
    type?: CommunityChannelType;
    sortOrder?: number;
    isArchived?: boolean;
}

export interface CommunityReportMessageSnapshotDTO {
    id: string;
    channelId: string;
    channelName?: string;
    senderId?: string;
    senderName?: string;
    body: string;
    isDeleted?: boolean;
    isPinned?: boolean;
    attachmentUrls?: string[];
    createdAt?: string;
    sender?: CommunityUserSummaryDTO | null;
    channel?: {
        id: string;
        name: string;
        slug: string;
    } | null;
}

export interface CommunityReportDTO {
    id: string;
    messageId: string;
    reason: CommunityReportReason;
    details?: string | null;
    status: CommunityReportStatus;
    resolutionNote?: string | null;
    createdAt: string;
    reviewedAt?: string | null;
    reporter?: CommunityUserSummaryDTO | null;
    reportedUser?:
        | (CommunityUserSummaryDTO & {
              email?: string | null;
              communityModeration?: CommunityModerationStateDTO | null;
          })
        | null;
    reviewedBy?: CommunityUserSummaryDTO | null;
    message?: CommunityReportMessageSnapshotDTO | null;
}

export interface AdminReportsQueryParams {
    page?: number;
    limit?: number;
    status?: CommunityReportStatus | "ALL";
    reason?: CommunityReportReason | "ALL";
}

export interface AdminReportsResponseDTO {
    reports: CommunityReportDTO[];
    pagination: PaginationMeta & {
        total: number;
    };
}

export interface AdminResolveReportRequestDTO {
    status: "REVIEWED" | "DISMISSED";
    resolutionNote?: string;
    deleteMessage?: boolean;
    muteSenderMinutes?: number;
}

export interface AdminUserModerationRequestDTO {
    action: CommunityModerationAction;
    muteDurationMinutes?: number;
    reason?: string;
}
