import { apiClient } from "@/config/apiClient";
import { API_ROUTES } from "@/constants/routes";
import { buildQueryParams } from "@/utils";
import type { ApiSuccessResponse } from "@/types";
import type {
    CreateJournalNoteInput,
    CreateJournalTagInput,
    JournalCalendarResponse,
    JournalDayDetailResponse,
    JournalNote,
    JournalTag,
    UpdateJournalNoteInput,
} from "../types/journal";

export const journalService = {
    getCalendar: async (params?: {
        from?: string;
        to?: string;
    }): Promise<JournalCalendarResponse> => {
        const query = buildQueryParams({
            from: params?.from,
            to: params?.to,
        });
        const response = await apiClient.get<ApiSuccessResponse<JournalCalendarResponse>>(
            API_ROUTES.JOURNAL.CALENDAR,
            { params: query }
        );
        return response.data.data;
    },

    getDayDetail: async (date: string): Promise<JournalDayDetailResponse> => {
        const response = await apiClient.get<ApiSuccessResponse<JournalDayDetailResponse>>(
            API_ROUTES.JOURNAL.DAY(date)
        );
        return response.data.data;
    },

    createNote: async (input: CreateJournalNoteInput): Promise<JournalNote> => {
        const response = await apiClient.post<ApiSuccessResponse<JournalNote>>(
            API_ROUTES.JOURNAL.NOTES,
            input
        );
        return response.data.data;
    },

    updateNote: async (id: string, input: UpdateJournalNoteInput): Promise<JournalNote> => {
        const response = await apiClient.patch<ApiSuccessResponse<JournalNote>>(
            API_ROUTES.JOURNAL.NOTE_BY_ID(id),
            input
        );
        return response.data.data;
    },

    deleteNote: async (id: string): Promise<void> => {
        await apiClient.delete(API_ROUTES.JOURNAL.NOTE_BY_ID(id));
    },

    getTags: async (): Promise<JournalTag[]> => {
        const response = await apiClient.get<ApiSuccessResponse<JournalTag[]>>(
            API_ROUTES.JOURNAL.TAGS
        );
        return response.data.data;
    },

    createTag: async (input: CreateJournalTagInput): Promise<JournalTag> => {
        const response = await apiClient.post<ApiSuccessResponse<JournalTag>>(
            API_ROUTES.JOURNAL.TAGS,
            input
        );
        return response.data.data;
    },

    deleteTag: async (id: string): Promise<void> => {
        await apiClient.delete(API_ROUTES.JOURNAL.TAG_BY_ID(id));
    },
};
