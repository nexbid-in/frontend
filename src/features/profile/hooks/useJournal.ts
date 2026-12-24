import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";
import { journalService } from "../services/journalService";
import type {
    CreateJournalNoteInput,
    CreateJournalTagInput,
    UpdateJournalNoteInput,
} from "../types/journal";

function extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof Error && error.message) {
        return error.message;
    }
    return fallback;
}

export function useJournalCalendarQuery(params?: { from?: string; to?: string }) {
    return useQuery({
        queryKey: QUERY_KEYS.journal.calendar(params),
        queryFn: () => journalService.getCalendar(params),
        placeholderData: keepPreviousData,
    });
}

export function useJournalDayQuery(date: string | null) {
    return useQuery({
        queryKey: QUERY_KEYS.journal.day(date ?? "none"),
        queryFn: () => journalService.getDayDetail(date!),
        enabled: Boolean(date),
    });
}

export function useJournalTagsQuery() {
    return useQuery({
        queryKey: QUERY_KEYS.journal.tags(),
        queryFn: () => journalService.getTags(),
    });
}

export function useCreateJournalNoteMutation() {
    const queryClient = useQueryClient();
    const dispatch = useAppDispatch();

    return useMutation({
        mutationFn: (input: CreateJournalNoteInput) => journalService.createNote(input),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.journal.all });
            dispatch(
                showToast({
                    type: "success",
                    title: "Note Saved",
                    message: "Journal entry added successfully.",
                })
            );
        },
        onError: (error) => {
            dispatch(
                showToast({
                    type: "error",
                    title: "Save Failed",
                    message: extractErrorMessage(error, "Failed to create journal note."),
                })
            );
        },
    });
}

export function useUpdateJournalNoteMutation() {
    const queryClient = useQueryClient();
    const dispatch = useAppDispatch();

    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: UpdateJournalNoteInput }) =>
            journalService.updateNote(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.journal.all });
            dispatch(
                showToast({
                    type: "success",
                    title: "Note Updated",
                    message: "Journal entry updated successfully.",
                })
            );
        },
        onError: (error) => {
            dispatch(
                showToast({
                    type: "error",
                    title: "Update Failed",
                    message: extractErrorMessage(error, "Failed to update journal note."),
                })
            );
        },
    });
}

export function useDeleteJournalNoteMutation() {
    const queryClient = useQueryClient();
    const dispatch = useAppDispatch();

    return useMutation({
        mutationFn: (id: string) => journalService.deleteNote(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.journal.all });
            dispatch(
                showToast({
                    type: "success",
                    title: "Note Deleted",
                    message: "Journal entry removed.",
                })
            );
        },
        onError: (error) => {
            dispatch(
                showToast({
                    type: "error",
                    title: "Delete Failed",
                    message: extractErrorMessage(error, "Failed to delete journal note."),
                })
            );
        },
    });
}

export function useCreateJournalTagMutation() {
    const queryClient = useQueryClient();
    const dispatch = useAppDispatch();

    return useMutation({
        mutationFn: (input: CreateJournalTagInput) => journalService.createTag(input),
        onSuccess: (tag) => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.journal.all });
            dispatch(
                showToast({
                    type: "success",
                    title: "Tag Created",
                    message: `"${tag.name}" added to your tags.`,
                })
            );
        },
        onError: (error) => {
            dispatch(
                showToast({
                    type: "error",
                    title: "Tag Creation Failed",
                    message: extractErrorMessage(error, "Failed to create tag."),
                })
            );
        },
    });
}

export function useDeleteJournalTagMutation() {
    const queryClient = useQueryClient();
    const dispatch = useAppDispatch();

    return useMutation({
        mutationFn: (id: string) => journalService.deleteTag(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.journal.all });
            dispatch(
                showToast({
                    type: "success",
                    title: "Tag Deleted",
                    message: "Tag removed from your library.",
                })
            );
        },
        onError: (error) => {
            dispatch(
                showToast({
                    type: "error",
                    title: "Delete Failed",
                    message: extractErrorMessage(error, "Failed to delete tag."),
                })
            );
        },
    });
}
