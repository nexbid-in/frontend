import { apiClient } from "@/config/apiClient";
import { API_ROUTES } from "@/constants/routes";
import { buildQueryParams, uploadSignedImageToCloudinary } from "@/utils";
import type { ApiSuccessResponse } from "@/types";
import type {
    ChannelMembershipResponseDTO,
    CommunityMessageDTO,
    CommunityUploadSignatureDTO,
    EditMessageRequestDTO,
    GetChannelMessagesResponseDTO,
    GetCommunityChannelsResponseDTO,
    ReportMessageRequestDTO,
    SendMessageRequestDTO,
    ToggleReactionResponseDTO,
} from "../types";

export const communityService = {
    getChannels: async (params?: {
        includeArchived?: boolean;
    }): Promise<GetCommunityChannelsResponseDTO> => {
        const queryParams = buildQueryParams({
            includeArchived: params?.includeArchived ? "true" : undefined,
        });
        const response = await apiClient.get<
            ApiSuccessResponse<GetCommunityChannelsResponseDTO>
        >(API_ROUTES.COMMUNITY.CHANNELS, { params: queryParams });
        return response.data.data;
    },

    getChannelMessages: async (
        channelId: string,
        params: { limit?: number; before?: string | null } = {}
    ): Promise<GetChannelMessagesResponseDTO> => {
        const queryParams = buildQueryParams({
            limit: params.limit ?? 40,
            before: params.before ?? undefined,
        });
        const response = await apiClient.get<
            ApiSuccessResponse<GetChannelMessagesResponseDTO>
        >(API_ROUTES.COMMUNITY.CHANNEL_MESSAGES(channelId), {
            params: queryParams,
        });
        return response.data.data;
    },

    markChannelRead: async (
        channelId: string,
        lastReadMessageId: string
    ): Promise<void> => {
        await apiClient.post(API_ROUTES.COMMUNITY.CHANNEL_READ(channelId), {
            lastReadMessageId,
        });
    },

    joinChannel: async (
        channelId: string
    ): Promise<ChannelMembershipResponseDTO> => {
        const response = await apiClient.post<
            ApiSuccessResponse<ChannelMembershipResponseDTO>
        >(API_ROUTES.COMMUNITY.CHANNEL_JOIN(channelId));
        return response.data.data;
    },

    leaveChannel: async (
        channelId: string
    ): Promise<ChannelMembershipResponseDTO> => {
        const response = await apiClient.post<
            ApiSuccessResponse<ChannelMembershipResponseDTO>
        >(API_ROUTES.COMMUNITY.CHANNEL_LEAVE(channelId));
        return response.data.data;
    },

    sendMessage: async (
        channelId: string,
        payload: SendMessageRequestDTO
    ): Promise<CommunityMessageDTO> => {
        const response = await apiClient.post<
            ApiSuccessResponse<CommunityMessageDTO | { message: CommunityMessageDTO }>
        >(API_ROUTES.COMMUNITY.CHANNEL_MESSAGES(channelId), payload);
        const data = response.data.data;
        return "message" in data ? data.message : data;
    },

    editMessage: async (
        messageId: string,
        payload: EditMessageRequestDTO
    ): Promise<CommunityMessageDTO> => {
        const response = await apiClient.patch<
            ApiSuccessResponse<CommunityMessageDTO | { message: CommunityMessageDTO }>
        >(API_ROUTES.COMMUNITY.MESSAGE_BY_ID(messageId), payload);
        const data = response.data.data;
        return "message" in data ? data.message : data;
    },

    deleteMessage: async (messageId: string): Promise<void> => {
        await apiClient.delete(API_ROUTES.COMMUNITY.MESSAGE_BY_ID(messageId));
    },

    toggleReaction: async (
        messageId: string,
        emoji: string
    ): Promise<ToggleReactionResponseDTO> => {
        const response = await apiClient.post<
            ApiSuccessResponse<ToggleReactionResponseDTO>
        >(API_ROUTES.COMMUNITY.MESSAGE_REACTIONS(messageId), { emoji });
        return response.data.data;
    },

    reportMessage: async (
        messageId: string,
        payload: ReportMessageRequestDTO
    ): Promise<void> => {
        await apiClient.post(API_ROUTES.COMMUNITY.MESSAGE_REPORT(messageId), payload);
    },

    getUploadSignature: async (): Promise<CommunityUploadSignatureDTO> => {
        const response = await apiClient.get<
            ApiSuccessResponse<CommunityUploadSignatureDTO>
        >(API_ROUTES.COMMUNITY.UPLOAD_SIGNATURE);
        return response.data.data;
    },

    uploadCommunityImages: async (files: File[]): Promise<string[]> => {
        if (files.length === 0) return [];
        return Promise.all(
            files.map(async (file) => {
                const signatureData = await communityService.getUploadSignature();
                return uploadSignedImageToCloudinary(
                    file,
                    signatureData,
                    "Failed to upload community image"
                );
            })
        );
    },
};
