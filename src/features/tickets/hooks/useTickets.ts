import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import type { ApiClientError } from "@/config/apiClient";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";
import { ticketService } from "../services/ticketService";
import type {
    AdminReplyMessageRequestDTO,
    AdminTicketsQueryParams,
    AdminUpdateTicketStatusRequestDTO,
    CreateTicketMessageRequestDTO,
    CreateTicketRequestDTO,
    TicketCategory,
    UserTicketDetailResponseDTO,
    UserTicketsQueryParams,
} from "../types";

function extractTicketErrorMessage(error: unknown, fallback: string): string {
    const apiError = error as ApiClientError | undefined;
    if (apiError?.code === "TICKET_REOPEN_LIMIT_REACHED") {
        return (
            apiError.message ||
            "This ticket has reached the maximum reopen limit (3/3). Please close it and create a new ticket."
        );
    }
    if (apiError?.code === "TICKET_ALREADY_CLOSED") {
        return apiError.message || "This ticket is already closed and cannot be modified.";
    }
    if (apiError?.code === "RATE_LIMIT_EXCEEDED" || apiError?.code === "TOO_MANY_REQUESTS") {
        return apiError.message || "Too many requests. Please wait a moment and try again.";
    }
    if (error instanceof Error && error.message) {
        return error.message;
    }
    return fallback;
}

export function useUserTicketsQuery(params: UserTicketsQueryParams) {
    return useQuery({
        queryKey: QUERY_KEYS.tickets.list(params),
        queryFn: () => ticketService.getUserTickets(params),
        placeholderData: keepPreviousData,
        staleTime: 1000 * 10,
    });
}

export function useUserTicketDetailQuery(ticketId: string | null) {
    return useQuery({
        queryKey: QUERY_KEYS.tickets.detail(ticketId ?? ""),
        queryFn: () => ticketService.getUserTicketDetail(ticketId ?? ""),
        enabled: Boolean(ticketId),
        staleTime: 1000 * 5,
    });
}

export function useTicketContextOrdersQuery(category: TicketCategory | null, enabled: boolean) {
    return useQuery({
        queryKey: QUERY_KEYS.tickets.contextOrders(),
        queryFn: () => ticketService.getContextOrders(),
        enabled: enabled && category === "ORDERS_AND_TRADING",
        staleTime: 1000 * 30,
    });
}

export function useTicketContextTopupsQuery(category: TicketCategory | null, enabled: boolean) {
    return useQuery({
        queryKey: QUERY_KEYS.tickets.contextTopups(),
        queryFn: () => ticketService.getContextTopups(),
        enabled: enabled && category === "PAYMENTS_AND_WALLET",
        staleTime: 1000 * 30,
    });
}

export function useCreateTicketMutation() {
    const queryClient = useQueryClient();
    const dispatch = useAppDispatch();

    return useMutation({
        mutationFn: async (input: {
            payload: CreateTicketRequestDTO;
            files?: File[];
        }) => {
            let attachmentUrls = input.payload.attachmentUrls;
            if (input.files && input.files.length > 0) {
                attachmentUrls = await ticketService.uploadTicketImages(input.files, "user");
            }
            return ticketService.createTicket({
                ...input.payload,
                attachmentUrls: attachmentUrls && attachmentUrls.length > 0 ? attachmentUrls : undefined,
            });
        },
        onSuccess: (created) => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tickets.lists() });
            dispatch(
                showToast({
                    title: "Support Ticket Created",
                    message: `Ticket ${created.ticketNumber} has been submitted.`,
                    type: "success",
                })
            );
        },
        onError: (error) => {
            dispatch(
                showToast({
                    title: "Failed to Create Ticket",
                    message: extractTicketErrorMessage(error, "Could not submit your support ticket."),
                    type: "error",
                })
            );
        },
    });
}

export function useReplyUserTicketMutation(ticketId: string) {
    const queryClient = useQueryClient();
    const dispatch = useAppDispatch();

    return useMutation({
        mutationFn: async (input: {
            payload: CreateTicketMessageRequestDTO;
            files?: File[];
        }) => {
            let attachmentUrls = input.payload.attachmentUrls;
            if (input.files && input.files.length > 0) {
                attachmentUrls = await ticketService.uploadTicketImages(input.files, "user");
            }
            return ticketService.replyToUserTicket(ticketId, {
                ...input.payload,
                attachmentUrls: attachmentUrls && attachmentUrls.length > 0 ? attachmentUrls : undefined,
            });
        },
        onSuccess: async (createdMessage) => {
            queryClient.setQueryData<UserTicketDetailResponseDTO>(
                QUERY_KEYS.tickets.detail(ticketId),
                (prev) => {
                    if (!prev) return prev;
                    const shouldReopen =
                        prev.status === "RESOLVED" || prev.status === "WAITING_ON_USER";
                    const hasMessage = prev.messages.some(
                        (m) => m.id === createdMessage.id
                    );
                    return {
                        ...prev,
                        status: shouldReopen ? "IN_PROGRESS" : prev.status,
                        resolvedAt: shouldReopen ? null : prev.resolvedAt,
                        lastMessageAt: createdMessage.createdAt,
                        lastMessageBy: createdMessage.senderRole,
                        messages: hasMessage
                            ? prev.messages
                            : [...prev.messages, createdMessage],
                    };
                }
            );
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tickets.lists() }),
                queryClient.invalidateQueries({
                    queryKey: QUERY_KEYS.tickets.detail(ticketId),
                }),
            ]);
        },
        onError: (error) => {
            dispatch(
                showToast({
                    title: "Reply Failed",
                    message: extractTicketErrorMessage(error, "Could not send your reply."),
                    type: "error",
                })
            );
        },
    });
}

export function useCloseTicketMutation() {
    const queryClient = useQueryClient();
    const dispatch = useAppDispatch();

    return useMutation({
        mutationFn: (ticketId: string) => ticketService.closeUserTicket(ticketId),
        onSuccess: (updated) => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tickets.lists() });
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tickets.detail(updated.id) });
            dispatch(
                showToast({
                    title: "Ticket Closed",
                    message: `Ticket ${updated.ticketNumber} has been closed.`,
                    type: "info",
                })
            );
        },
        onError: (error) => {
            dispatch(
                showToast({
                    title: "Failed to Close Ticket",
                    message: extractTicketErrorMessage(error, "Could not close this ticket."),
                    type: "error",
                })
            );
        },
    });
}

export function useAdminTicketMetricsQuery() {
    return useQuery({
        queryKey: QUERY_KEYS.admin.ticketMetrics(),
        queryFn: () => ticketService.getAdminMetrics(),
        staleTime: 1000 * 10,
    });
}

export function useAdminTicketsQueueQuery(params: AdminTicketsQueryParams) {
    return useQuery({
        queryKey: QUERY_KEYS.admin.ticketQueue(params),
        queryFn: () => ticketService.getAdminTickets(params),
        placeholderData: keepPreviousData,
        staleTime: 1000 * 10,
    });
}

export function useAdminTicketDetailQuery(ticketId: string | null) {
    return useQuery({
        queryKey: QUERY_KEYS.admin.ticketDetail(ticketId ?? ""),
        queryFn: () => ticketService.getAdminTicketDetail(ticketId ?? ""),
        enabled: Boolean(ticketId),
        staleTime: 1000 * 5,
    });
}

export function useReplyAdminTicketMutation(ticketId: string) {
    const queryClient = useQueryClient();
    const dispatch = useAppDispatch();

    return useMutation({
        mutationFn: async (input: {
            payload: AdminReplyMessageRequestDTO;
            files?: File[];
        }) => {
            let attachmentUrls = input.payload.attachmentUrls;
            if (input.files && input.files.length > 0) {
                attachmentUrls = await ticketService.uploadTicketImages(input.files, "admin");
            }
            return ticketService.replyToAdminTicket(ticketId, {
                ...input.payload,
                attachmentUrls: attachmentUrls && attachmentUrls.length > 0 ? attachmentUrls : undefined,
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.ticketMetrics() });
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.ticketQueues() });
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.ticketDetail(ticketId) });
        },
        onError: (error) => {
            dispatch(
                showToast({
                    title: "Failed to Send Reply",
                    message: extractTicketErrorMessage(error, "Could not send admin reply."),
                    type: "error",
                })
            );
        },
    });
}

export function useUpdateAdminTicketStatusMutation(ticketId: string) {
    const queryClient = useQueryClient();
    const dispatch = useAppDispatch();

    return useMutation({
        mutationFn: (payload: AdminUpdateTicketStatusRequestDTO) =>
            ticketService.updateAdminTicketStatus(ticketId, payload),
        onSuccess: (updated) => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.ticketMetrics() });
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.ticketQueues() });
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.ticketDetail(ticketId) });
            dispatch(
                showToast({
                    title: "Ticket Updated",
                    message: `${updated.ticketNumber} updated successfully.`,
                    type: "success",
                })
            );
        },
        onError: (error) => {
            dispatch(
                showToast({
                    title: "Update Failed",
                    message: extractTicketErrorMessage(error, "Could not update ticket."),
                    type: "error",
                })
            );
        },
    });
}
