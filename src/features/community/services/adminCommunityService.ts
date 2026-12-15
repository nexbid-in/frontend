import { apiClient } from "@/config/apiClient";
import { API_ROUTES } from "@/constants/routes";
import { buildQueryParams } from "@/utils";
import type { ApiSuccessResponse } from "@/types";
import { communityService } from "./communityService";
import type {
    AdminCreateChannelRequestDTO,
    AdminReportsQueryParams,
    AdminReportsResponseDTO,
    AdminResolveReportRequestDTO,
    AdminUpdateChannelRequestDTO,
    AdminUserModerationRequestDTO,
    CommunityChannelDTO,
    CommunityMessageDTO,
    CommunityModerationStateDTO,
    CommunityReportDTO,
} from "../types";

export const adminCommunityService = {
    getChannels: async (): Promise<CommunityChannelDTO[]> => {
        const data = await communityService.getChannels({ includeArchived: true });
        return data.channels ?? [];
    },

    createChannel: async (
        payload: AdminCreateChannelRequestDTO
    ): Promise<CommunityChannelDTO> => {
        const response = await apiClient.post<
            ApiSuccessResponse<CommunityChannelDTO | { channel: CommunityChannelDTO }>
        >(API_ROUTES.ADMIN.COMMUNITY_CHANNELS, payload);
        const data = response.data.data;
        return "channel" in data ? data.channel : data;
    },

    updateChannel: async (
        channelId: string,
        payload: AdminUpdateChannelRequestDTO
    ): Promise<CommunityChannelDTO> => {
        const response = await apiClient.patch<
            ApiSuccessResponse<CommunityChannelDTO | { channel: CommunityChannelDTO }>
        >(API_ROUTES.ADMIN.COMMUNITY_CHANNEL_BY_ID(channelId), payload);
        const data = response.data.data;
        return "channel" in data ? data.channel : data;
    },

    getReports: async (
        params: AdminReportsQueryParams = {}
    ): Promise<AdminReportsResponseDTO> => {
        const queryParams = buildQueryParams(
            {
                page: params.page ?? 1,
                limit: params.limit ?? 20,
                status: params.status,
                reason: params.reason,
            },
            { filterSentinelKeys: ["status", "reason"] }
        );
        const response = await apiClient.get<ApiSuccessResponse<AdminReportsResponseDTO>>(
            API_ROUTES.ADMIN.COMMUNITY_REPORTS,
            { params: queryParams }
        );
        return response.data.data;
    },

    resolveReport: async (
        reportId: string,
        payload: AdminResolveReportRequestDTO
    ): Promise<CommunityReportDTO> => {
        const response = await apiClient.patch<
            ApiSuccessResponse<CommunityReportDTO | { report: CommunityReportDTO }>
        >(API_ROUTES.ADMIN.COMMUNITY_REPORT_BY_ID(reportId), payload);
        const data = response.data.data;
        return "report" in data ? data.report : data;
    },

    pinMessage: async (
        messageId: string,
        isPinned: boolean
    ): Promise<CommunityMessageDTO> => {
        const response = await apiClient.patch<
            ApiSuccessResponse<CommunityMessageDTO | { message: CommunityMessageDTO }>
        >(API_ROUTES.ADMIN.COMMUNITY_MESSAGE_PIN(messageId), { isPinned });
        const data = response.data.data;
        return "message" in data ? data.message : data;
    },

    deleteMessage: async (messageId: string): Promise<void> => {
        await apiClient.delete(API_ROUTES.ADMIN.COMMUNITY_MESSAGE_BY_ID(messageId));
    },

    moderateUser: async (
        userId: string,
        payload: AdminUserModerationRequestDTO
    ): Promise<CommunityModerationStateDTO | void> => {
        const response = await apiClient.patch<
            ApiSuccessResponse<CommunityModerationStateDTO | undefined>
        >(API_ROUTES.ADMIN.COMMUNITY_USER_MODERATION(userId), payload);
        return response.data?.data;
    },
};
