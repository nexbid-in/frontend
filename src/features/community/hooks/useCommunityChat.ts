import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";
import type { ApiClientError } from "@/config/apiClient";
import { COMMUNITY_DEFAULT_DISCLAIMER } from "../constants/communityMeta";
import { adminCommunityService } from "../services/adminCommunityService";
import { communityService } from "../services/communityService";
import {
    CommunityWebSocketClient,
    type CommunityWsStatus,
} from "../services/communityWebSocketService";
import type {
    CommunityChannelDTO,
    CommunityMessageDTO,
    CommunityModerationStateDTO,
    CommunityReactionDTO,
    ReportMessageRequestDTO,
} from "../types";
import {
    deduplicateAndSortMessages,
    formatUserDisplayName,
    mergeReactions,
} from "../utils/messageFormatting";

const MESSAGES_PAGE_SIZE = 40;
const TYPING_EXPIRY_MS = 5000;
const TYPING_THROTTLE_MS = 2500;

function isBannedApiError(err: unknown): boolean {
    const apiErr = err as ApiClientError | undefined;
    if (apiErr?.code === "COMMUNITY_USER_BANNED") return true;
    const msg = err instanceof Error ? err.message.toLowerCase() : "";
    return msg.includes("banned");
}

export interface SendCommunityMessageInput {
    body: string;
    parentMessageId?: string | null;
    files?: File[];
}

export interface EditCommunityMessageInput {
    body: string;
}

export interface ScrollSignal {
    id: number;
    mode: "bottom" | "if-near-bottom" | "none";
}

interface TypingEntry {
    userId: string;
    name: string;
    expiresAt: number;
}

function sortChannels(channels: CommunityChannelDTO[]): CommunityChannelDTO[] {
    return [...channels]
        .filter((c) => !c.isArchived)
        .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function useCommunityChat({
    currentUserId,
    initialChannelId,
}: {
    currentUserId?: string;
    initialChannelId?: string | null;
}) {
    const dispatch = useAppDispatch();

    const [channels, setChannels] = useState<CommunityChannelDTO[]>([]);
    const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
    const [messages, setMessages] = useState<CommunityMessageDTO[]>([]);
    const [pinnedMessages, setPinnedMessages] = useState<CommunityMessageDTO[]>([]);
    const [hasMore, setHasMore] = useState(false);
    const [nextCursor, setNextCursor] = useState<string | null>(null);
    const [onlineUsersCount, setOnlineUsersCount] = useState(0);
    const [channelOnlineCount, setChannelOnlineCount] = useState(0);
    const [moderation, setModeration] = useState<CommunityModerationStateDTO>({
        isBanned: false,
        isMuted: false,
        mutedUntil: null,
        reason: null,
    });
    const [disclaimer, setDisclaimer] = useState<string>(COMMUNITY_DEFAULT_DISCLAIMER);
    const [wsStatus, setWsStatus] = useState<CommunityWsStatus>("disconnected");

    const [isLoadingChannels, setIsLoadingChannels] = useState(true);
    const [isLoadingMessages, setIsLoadingMessages] = useState(false);
    const [isLoadingOlder, setIsLoadingOlder] = useState(false);
    const [channelsError, setChannelsError] = useState<string | null>(null);
    const [messagesError, setMessagesError] = useState<string | null>(null);
    const [rateLimitMessage, setRateLimitMessage] = useState<string | null>(null);

    const [typingMap, setTypingMap] = useState<Record<string, TypingEntry>>({});
    const [membershipLoadingIds, setMembershipLoadingIds] = useState<
        Record<string, boolean>
    >({});
    const [unfocusedUnreadCount, setUnfocusedUnreadCount] = useState(0);
    const [isTabFocused, setIsTabFocused] = useState<boolean>(() => {
        if (typeof document === "undefined") return true;
        return document.visibilityState === "visible" && document.hasFocus();
    });
    const [scrollSignal, setScrollSignal] = useState<ScrollSignal>({
        id: 0,
        mode: "none",
    });

    const wsClientRef = useRef<CommunityWebSocketClient | null>(null);
    const activeChannelIdRef = useRef<string | null>(activeChannelId);
    activeChannelIdRef.current = activeChannelId;

    const isTabFocusedRef = useRef(isTabFocused);
    isTabFocusedRef.current = isTabFocused;

    const messagesRef = useRef(messages);
    messagesRef.current = messages;

    const channelsRef = useRef(channels);
    channelsRef.current = channels;

    const lastTypingSentAtRef = useRef<number>(0);
    const typingStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastMarkedReadIdRef = useRef<Record<string, string>>({});
    const rateLimitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const triggerScroll = useCallback((mode: ScrollSignal["mode"]) => {
        setScrollSignal((prev) => ({ id: prev.id + 1, mode }));
    }, []);

    const markChannelRead = useCallback(
        async (
            channelId: string,
            lastReadMessageId?: string,
            options?: { force?: boolean }
        ) => {
            if (!lastReadMessageId) return;
            const target = channelsRef.current.find((c) => c.id === channelId);
            if (!options?.force && (!target || !target.isJoined)) return;
            if (lastMarkedReadIdRef.current[channelId] === lastReadMessageId) return;
            lastMarkedReadIdRef.current[channelId] = lastReadMessageId;

            setChannels((prev) =>
                prev.map((ch) =>
                    ch.id === channelId ? { ...ch, unreadCount: 0 } : ch
                )
            );

            try {
                await communityService.markChannelRead(channelId, lastReadMessageId);
            } catch {
                // Non-fatal; allow future read sync
                delete lastMarkedReadIdRef.current[channelId];
            }
        },
        []
    );

    const syncChannelNotJoined = useCallback((channelId: string | null) => {
        if (!channelId) return;
        delete lastMarkedReadIdRef.current[channelId];
        setChannels((prev) =>
            prev.map((ch) =>
                ch.id === channelId
                    ? { ...ch, isJoined: false, joinedAt: null, unreadCount: 0 }
                    : ch
            )
        );
    }, []);

    const handleChannelActionError = useCallback(
        (
            err: unknown,
            channelId: string | null,
            fallbackTitle: string,
            fallbackMessage: string
        ) => {
            const apiErr = err as ApiClientError | undefined;
            if (apiErr?.code === "COMMUNITY_CHANNEL_NOT_JOINED") {
                syncChannelNotJoined(channelId);
                dispatch(
                    showToast({
                        type: "warning",
                        title: "Join Required",
                        message:
                            apiErr.message ||
                            "Join this channel to send messages and react.",
                    })
                );
                return;
            }
            dispatch(
                showToast({
                    type: "error",
                    title: fallbackTitle,
                    message: err instanceof Error ? err.message : fallbackMessage,
                })
            );
        },
        [dispatch, syncChannelNotJoined]
    );

    const loadChannelMessages = useCallback(
        async (channelId: string, options?: { silent?: boolean }) => {
            if (!options?.silent) {
                setIsLoadingMessages(true);
            }
            setMessagesError(null);

            try {
                const data = await communityService.getChannelMessages(channelId, {
                    limit: MESSAGES_PAGE_SIZE,
                });

                if (activeChannelIdRef.current !== channelId) return;

                const sorted = deduplicateAndSortMessages(data.messages ?? []);
                const latestMessage = sorted[sorted.length - 1];
                const existingChannel = channelsRef.current.find(
                    (c) => c.id === channelId
                );
                const isJoined =
                    data.channel?.isJoined ?? existingChannel?.isJoined ?? false;

                setMessages(sorted);
                setPinnedMessages(data.pinnedMessages ?? []);
                setHasMore(Boolean(data.hasMore));
                setNextCursor(data.nextCursor ?? null);
                setChannelOnlineCount(data.channelOnlineCount ?? 0);

                if (data.channel) {
                    setChannels((prev) =>
                        sortChannels(
                            prev.map((ch) =>
                                ch.id === channelId
                                    ? {
                                          ...ch,
                                          ...data.channel,
                                          isJoined,
                                          joinedAt:
                                              data.channel.joinedAt ?? ch.joinedAt,
                                          memberCount:
                                              data.channel.memberCount ?? ch.memberCount,
                                          lastMessagePreview:
                                              data.channel.lastMessagePreview ??
                                              (latestMessage
                                                  ? {
                                                        id: latestMessage.id,
                                                        body: latestMessage.body,
                                                        senderName: formatUserDisplayName(
                                                            latestMessage.sender
                                                        ),
                                                        createdAt: latestMessage.createdAt,
                                                    }
                                                  : ch.lastMessagePreview),
                                          lastMessageAt:
                                              data.channel.lastMessageAt ??
                                              latestMessage?.createdAt ??
                                              ch.lastMessageAt,
                                          unreadCount: 0,
                                      }
                                    : ch
                            )
                        )
                    );
                }

                if (latestMessage && isJoined) {
                    void markChannelRead(channelId, latestMessage.id, { force: true });
                }

                if (!options?.silent) {
                    triggerScroll("bottom");
                }
            } catch (err) {
                if (activeChannelIdRef.current !== channelId) return;
                if (isBannedApiError(err)) {
                    setModeration((prev) => ({ ...prev, isBanned: true }));
                }
                const message =
                    err instanceof Error ? err.message : "Failed to load channel messages.";
                setMessagesError(message);
            } finally {
                if (!options?.silent && activeChannelIdRef.current === channelId) {
                    setIsLoadingMessages(false);
                }
            }
        },
        [markChannelRead, triggerScroll]
    );

    const loadChannels = useCallback(async () => {
        setIsLoadingChannels(true);
        setChannelsError(null);

        try {
            const data = await communityService.getChannels();
            const sorted = sortChannels(data.channels ?? []);
            setChannels(sorted);
            setOnlineUsersCount(data.onlineUsersCount ?? 0);
            if (data.moderation) {
                setModeration(data.moderation);
            }
            if (data.disclaimer) {
                setDisclaimer(data.disclaimer);
            }

            setActiveChannelId((prev) => {
                if (prev && sorted.some((c) => c.id === prev)) {
                    return prev;
                }
                if (initialChannelId && sorted.some((c) => c.id === initialChannelId)) {
                    return initialChannelId;
                }
                return null;
            });
        } catch (err) {
            if (isBannedApiError(err)) {
                setModeration((prev) => ({ ...prev, isBanned: true }));
            }
            setChannelsError(
                err instanceof Error ? err.message : "Failed to load community channels."
            );
        } finally {
            setIsLoadingChannels(false);
        }
    }, [initialChannelId]);

    useEffect(() => {
        if (!currentUserId) return;
        void loadChannels();
    }, [currentUserId, loadChannels]);

    // Switch channel messages & WS room subscription when activeChannelId changes
    useEffect(() => {
        if (!activeChannelId) return;

        setTypingMap({});
        setMessages([]);
        setPinnedMessages([]);
        setHasMore(false);
        setNextCursor(null);

        wsClientRef.current?.joinChannel(activeChannelId);
        void loadChannelMessages(activeChannelId);
    }, [activeChannelId, loadChannelMessages]);

    // Track browser tab focus/visibility and dynamically update tab title
    useEffect(() => {
        const handleFocusChange = () => {
            const focused =
                document.visibilityState === "visible" && document.hasFocus();
            setIsTabFocused(focused);

            if (focused) {
                setUnfocusedUnreadCount(0);
                wsClientRef.current?.ensureConnected();
                const currentCh = activeChannelIdRef.current;
                const latestMsg = messagesRef.current[messagesRef.current.length - 1];
                if (currentCh && latestMsg) {
                    void markChannelRead(currentCh, latestMsg.id);
                }
            }
        };

        window.addEventListener("focus", handleFocusChange);
        window.addEventListener("blur", handleFocusChange);
        document.addEventListener("visibilitychange", handleFocusChange);

        return () => {
            window.removeEventListener("focus", handleFocusChange);
            window.removeEventListener("blur", handleFocusChange);
            document.removeEventListener("visibilitychange", handleFocusChange);
        };
    }, [markChannelRead]);

    useEffect(() => {
        if (!isTabFocused && unfocusedUnreadCount > 0) {
            document.title = `(${unfocusedUnreadCount}) Community | NexBid`;
        } else {
            document.title = "Community | NexBid";
        }
    }, [isTabFocused, unfocusedUnreadCount]);

    useEffect(() => {
        return () => {
            document.title = "nexbid";
        };
    }, []);

    // Expire stale typing indicators
    useEffect(() => {
        const interval = setInterval(() => {
            const now = Date.now();
            setTypingMap((prev) => {
                const entries = Object.entries(prev);
                if (entries.length === 0) return prev;
                let changed = false;
                const next: Record<string, TypingEntry> = {};
                for (const [key, val] of entries) {
                    if (val.expiresAt > now) {
                        next[key] = val;
                    } else {
                        changed = true;
                    }
                }
                return changed ? next : prev;
            });
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    // Connect /ws/community WebSocket
    useEffect(() => {
        if (!currentUserId) return;

        const client = wsClientRef.current ?? new CommunityWebSocketClient();
        wsClientRef.current = client;

        client.updateCallbacks({
            onStatusChange: setWsStatus,
            onConnected: (data, isReconnect) => {
                if (typeof data.onlineUsersCount === "number" && data.onlineUsersCount > 0) {
                    setOnlineUsersCount(data.onlineUsersCount);
                }
                if (isReconnect) {
                    void loadChannels();
                    if (activeChannelIdRef.current) {
                        void loadChannelMessages(activeChannelIdRef.current, {
                            silent: true,
                        });
                    }
                }
            },
            onPresenceUpdate: (data) => {
                if (typeof data.onlineUsersCount === "number") {
                    setOnlineUsersCount(data.onlineUsersCount);
                }
            },
            onChannelPresenceUpdate: (data) => {
                if (typeof data.onlineUsersCount === "number") {
                    setOnlineUsersCount(data.onlineUsersCount);
                }
                if (data.channelId === activeChannelIdRef.current) {
                    setChannelOnlineCount(data.channelOnlineCount ?? 0);
                }
            },
            onChannelMembershipUpdated: (data) => {
                setChannels((prev) =>
                    prev.map((ch) =>
                        ch.id === data.channelId
                            ? { ...ch, memberCount: data.memberCount }
                            : ch
                    )
                );
            },
            onChannelActivity: (data) => {
                const isActive = data.channelId === activeChannelIdRef.current;
                const fromOtherUser =
                    Boolean(data.senderId) && data.senderId !== currentUserId;
                const targetChannel = channelsRef.current.find(
                    (c) => c.id === data.channelId
                );
                const isJoined = Boolean(targetChannel?.isJoined);
                const resolvedPreview =
                    data.lastMessagePreview !== undefined
                        ? data.lastMessagePreview
                        : data.bodyPreview !== undefined
                        ? {
                              id: data.messageId,
                              body: data.bodyPreview,
                              senderName: data.senderName,
                              createdAt: data.createdAt,
                          }
                        : undefined;

                setChannels((prev) =>
                    prev.map((ch) => {
                        if (ch.id !== data.channelId) return ch;
                        const nextUnread = !ch.isJoined
                            ? 0
                            : isActive
                            ? isTabFocusedRef.current
                                ? 0
                                : ch.unreadCount +
                                  (fromOtherUser ? data.unreadDelta ?? 1 : 0)
                            : ch.unreadCount +
                              (data.senderId === currentUserId
                                  ? 0
                                  : data.unreadDelta ?? 1);

                        return {
                            ...ch,
                            unreadCount: nextUnread,
                            lastMessagePreview:
                                resolvedPreview !== undefined
                                    ? resolvedPreview
                                    : ch.lastMessagePreview,
                            lastMessageAt:
                                data.lastMessageAt ?? data.createdAt ?? ch.lastMessageAt,
                            lastMessageId:
                                data.lastMessageId ?? data.messageId ?? ch.lastMessageId,
                        };
                    })
                );

                if (
                    isJoined &&
                    !isActive &&
                    !isTabFocusedRef.current &&
                    data.senderId !== currentUserId
                ) {
                    setUnfocusedUnreadCount((prev) => prev + (data.unreadDelta ?? 1));
                }
            },
            onChannelUpdated: (updatedChannel) => {
                setChannels((prev) => {
                    const exists = prev.some((c) => c.id === updatedChannel.id);
                    const merged = exists
                        ? prev.map((c) =>
                              c.id === updatedChannel.id
                                  ? {
                                        ...c,
                                        ...updatedChannel,
                                        isJoined: c.isJoined,
                                        joinedAt: c.joinedAt,
                                        unreadCount: c.unreadCount,
                                    }
                                  : c
                          )
                        : [
                              ...prev,
                              {
                                  ...updatedChannel,
                                  isJoined: updatedChannel.isJoined ?? false,
                                  joinedAt: updatedChannel.joinedAt ?? null,
                                  memberCount: updatedChannel.memberCount ?? 0,
                                  unreadCount: updatedChannel.unreadCount ?? 0,
                              },
                          ];
                    return sortChannels(merged.filter((c) => !c.isArchived));
                });

                if (
                    updatedChannel.isArchived &&
                    activeChannelIdRef.current === updatedChannel.id
                ) {
                    setActiveChannelId(null);
                }
            },
            onMessageCreated: (incoming) => {
                const senderId = incoming.sender?.id ?? incoming.senderId;
                const isOwn = senderId === currentUserId;

                if (incoming.channelId === activeChannelIdRef.current) {
                    const isJoined = Boolean(
                        channelsRef.current.find((c) => c.id === incoming.channelId)
                            ?.isJoined
                    );
                    let wasAppended = false;
                    setMessages((prev) => {
                        if (prev.some((m) => m.id === incoming.id)) {
                            return prev;
                        }
                        wasAppended = true;
                        return deduplicateAndSortMessages([...prev, incoming]);
                    });

                    if (senderId) {
                        setTypingMap((prev) => {
                            if (!prev[senderId]) return prev;
                            const next = { ...prev };
                            delete next[senderId];
                            return next;
                        });
                    }

                    setChannels((prev) =>
                        prev.map((ch) =>
                            ch.id === incoming.channelId
                                ? {
                                      ...ch,
                                      lastMessagePreview: {
                                          id: incoming.id,
                                          body: incoming.body,
                                          senderName: formatUserDisplayName(
                                              incoming.sender
                                          ),
                                          type: incoming.type,
                                          createdAt: incoming.createdAt,
                                      },
                                      lastMessageAt: incoming.createdAt,
                                      lastMessageId: incoming.id,
                                      unreadCount:
                                          !ch.isJoined || isTabFocusedRef.current
                                              ? 0
                                              : ch.unreadCount,
                                  }
                                : ch
                        )
                    );

                    if (wasAppended) {
                        triggerScroll(isOwn ? "bottom" : "if-near-bottom");
                    }

                    if (isJoined && isTabFocusedRef.current) {
                        void markChannelRead(incoming.channelId, incoming.id);
                    } else if (isJoined && !isOwn && wasAppended) {
                        setUnfocusedUnreadCount((prev) => prev + 1);
                    }
                }
            },
            onMessageUpdated: (updated) => {
                if (updated.channelId !== activeChannelIdRef.current) return;
                setMessages((prev) =>
                    prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m))
                );
                setPinnedMessages((prev) =>
                    prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m))
                );
            },
            onMessageDeleted: (data) => {
                if (data.channelId !== activeChannelIdRef.current) return;
                setMessages((prev) =>
                    prev.map((m) =>
                        m.id === data.messageId
                            ? {
                                  ...m,
                                  isDeleted: true,
                                  body: "[This message was deleted]",
                                  attachmentUrls: [],
                                  isPinned: false,
                              }
                            : m
                    )
                );
                setPinnedMessages((prev) => prev.filter((m) => m.id !== data.messageId));
            },
            onMessagePinned: (data) => {
                if (data.channelId !== activeChannelIdRef.current) return;
                const targetId = data.messageId ?? data.id;
                if (!targetId) return;

                const incomingMessage =
                    data.message ??
                    (data.id ? (data as unknown as CommunityMessageDTO) : undefined);

                setMessages((prev) =>
                    prev.map((m) =>
                        m.id === targetId ? { ...m, isPinned: data.isPinned } : m
                    )
                );

                if (Array.isArray(data.pinnedMessages)) {
                    setPinnedMessages(data.pinnedMessages);
                } else if (data.isPinned) {
                    setPinnedMessages((prev) => {
                        if (prev.some((m) => m.id === targetId)) {
                            return prev.map((m) =>
                                m.id === targetId
                                    ? { ...m, ...(incomingMessage ?? {}), isPinned: true }
                                    : m
                            );
                        }
                        const target =
                            incomingMessage ??
                            messagesRef.current.find((m) => m.id === targetId);
                        return target
                            ? [{ ...target, isPinned: true }, ...prev]
                            : prev;
                    });
                } else {
                    setPinnedMessages((prev) =>
                        prev.filter((m) => m.id !== targetId)
                    );
                }
            },
            onReactionUpdated: (data) => {
                if (data.channelId && data.channelId !== activeChannelIdRef.current) return;
                const actorId = data.actorId ?? data.userId;
                setMessages((prev) =>
                    prev.map((m) =>
                        m.id === data.messageId
                            ? {
                                  ...m,
                                  reactions: mergeReactions(
                                      m.reactions ?? [],
                                      data.reactions ?? [],
                                      currentUserId,
                                      actorId
                                  ),
                              }
                            : m
                    )
                );
            },
            onTyping: (data) => {
                if (
                    data.channelId !== activeChannelIdRef.current ||
                    !data.userId ||
                    data.userId === currentUserId
                ) {
                    return;
                }

                setTypingMap((prev) => {
                    if (!data.isTyping) {
                        if (!prev[data.userId]) return prev;
                        const next = { ...prev };
                        delete next[data.userId];
                        return next;
                    }
                    const displayName =
                        data.userName?.trim() ||
                        `${data.firstName ?? ""} ${data.lastName ?? ""}`.trim() ||
                        "Someone";

                    return {
                        ...prev,
                        [data.userId]: {
                            userId: data.userId,
                            name: displayName,
                            expiresAt: Date.now() + TYPING_EXPIRY_MS,
                        },
                    };
                });
            },
            onModerationUpdated: (nextModeration) => {
                setModeration(nextModeration);
                if (nextModeration.isBanned) {
                    dispatch(
                        showToast({
                            type: "error",
                            title: "Community Access Restricted",
                            message:
                                nextModeration.reason ||
                                "You have been banned from posting in community chat.",
                        })
                    );
                } else if (nextModeration.isMuted) {
                    dispatch(
                        showToast({
                            type: "warning",
                            title: "Temporarily Muted",
                            message:
                                nextModeration.reason ||
                                "You are temporarily muted in community chat.",
                        })
                    );
                } else {
                    dispatch(
                        showToast({
                            type: "success",
                            title: "Moderation Updated",
                            message: "Your community posting access has been restored.",
                        })
                    );
                }
                if (!nextModeration.isBanned) {
                    setChannelsError(null);
                    setMessagesError(null);
                    void loadChannels();
                }
            },
        });

        client.connect();

        return () => {
            if (typingStopTimerRef.current) {
                clearTimeout(typingStopTimerRef.current);
            }
            if (rateLimitTimerRef.current) {
                clearTimeout(rateLimitTimerRef.current);
            }
            client.disconnect();
        };
    }, [currentUserId, dispatch, loadChannelMessages, loadChannels, markChannelRead, triggerScroll]);

    const selectChannel = useCallback((channelId: string) => {
        if (channelId === activeChannelIdRef.current) return;
        setActiveChannelId(channelId);
    }, []);

    const loadOlderMessages = useCallback(async () => {
        const channelId = activeChannelIdRef.current;
        if (!channelId || !hasMore || !nextCursor || isLoadingOlder) return;

        setIsLoadingOlder(true);
        try {
            const data = await communityService.getChannelMessages(channelId, {
                limit: MESSAGES_PAGE_SIZE,
                before: nextCursor,
            });
            if (activeChannelIdRef.current !== channelId) return;

            setMessages((prev) =>
                deduplicateAndSortMessages([...(data.messages ?? []), ...prev])
            );
            setHasMore(Boolean(data.hasMore));
            setNextCursor(data.nextCursor ?? null);
        } catch (err) {
            dispatch(
                showToast({
                    type: "error",
                    title: "Could not load history",
                    message:
                        err instanceof Error
                            ? err.message
                            : "Failed to load older messages.",
                })
            );
        } finally {
            setIsLoadingOlder(false);
        }
    }, [dispatch, hasMore, isLoadingOlder, nextCursor]);

    const stopTyping = useCallback(() => {
        if (typingStopTimerRef.current) {
            clearTimeout(typingStopTimerRef.current);
            typingStopTimerRef.current = null;
        }
        const channelId = activeChannelIdRef.current;
        if (channelId && lastTypingSentAtRef.current > 0) {
            lastTypingSentAtRef.current = 0;
            wsClientRef.current?.sendTypingStop(channelId);
        }
    }, []);

    const notifyTyping = useCallback(() => {
        const channelId = activeChannelIdRef.current;
        if (!channelId) return;

        const now = Date.now();
        if (now - lastTypingSentAtRef.current >= TYPING_THROTTLE_MS) {
            lastTypingSentAtRef.current = now;
            wsClientRef.current?.sendTypingStart(channelId);
        }

        if (typingStopTimerRef.current) {
            clearTimeout(typingStopTimerRef.current);
        }
        typingStopTimerRef.current = setTimeout(() => {
            stopTyping();
        }, 3000);
    }, [stopTyping]);

    const sendMessage = useCallback(
        async (input: SendCommunityMessageInput): Promise<boolean> => {
            const channelId = activeChannelIdRef.current;
            if (!channelId) return false;

            try {
                setRateLimitMessage(null);
                const attachmentUrls =
                    input.files && input.files.length > 0
                        ? await communityService.uploadCommunityImages(input.files)
                        : [];

                const created = await communityService.sendMessage(channelId, {
                    body: input.body,
                    parentMessageId: input.parentMessageId ?? undefined,
                    attachmentUrls,
                });

                stopTyping();

                setMessages((prev) => {
                    if (prev.some((m) => m.id === created.id)) return prev;
                    return deduplicateAndSortMessages([...prev, created]);
                });
                triggerScroll("bottom");
                void markChannelRead(channelId, created.id);
                return true;
            } catch (err) {
                const apiErr = err as ApiClientError;
                if (apiErr?.code === "COMMUNITY_RATE_LIMIT_EXCEEDED") {
                    const msg =
                        apiErr.message ||
                        "You are sending messages too quickly. Please wait a few seconds.";
                    setRateLimitMessage(msg);
                    if (rateLimitTimerRef.current) {
                        clearTimeout(rateLimitTimerRef.current);
                    }
                    rateLimitTimerRef.current = setTimeout(() => {
                        setRateLimitMessage(null);
                    }, 6000);
                    dispatch(
                        showToast({
                            type: "warning",
                            title: "Slow down",
                            message: msg,
                        })
                    );
                } else {
                    handleChannelActionError(
                        err,
                        channelId,
                        "Message Failed",
                        "Unable to send message."
                    );
                }
                return false;
            }
        },
        [dispatch, handleChannelActionError, markChannelRead, stopTyping, triggerScroll]
    );

    const joinChannel = useCallback(
        async (channelId: string): Promise<boolean> => {
            if (!channelId || membershipLoadingIds[channelId]) return false;

            setMembershipLoadingIds((prev) => ({ ...prev, [channelId]: true }));
            try {
                const res = await communityService.joinChannel(channelId);
                setChannels((prev) =>
                    prev.map((ch) =>
                        ch.id === channelId
                            ? {
                                  ...ch,
                                  isJoined: res.isJoined ?? true,
                                  joinedAt: res.joinedAt ?? new Date().toISOString(),
                                  memberCount: res.memberCount ?? ch.memberCount,
                                  unreadCount: 0,
                              }
                            : ch
                    )
                );

                if (activeChannelIdRef.current === channelId) {
                    const latestMsg =
                        messagesRef.current[messagesRef.current.length - 1];
                    if (latestMsg) {
                        void markChannelRead(channelId, latestMsg.id, { force: true });
                    }
                }
                return true;
            } catch (err) {
                if (isBannedApiError(err)) {
                    setModeration((prev) => ({ ...prev, isBanned: true }));
                }
                dispatch(
                    showToast({
                        type: "error",
                        title: "Join Failed",
                        message:
                            err instanceof Error
                                ? err.message
                                : "Could not join this channel.",
                    })
                );
                return false;
            } finally {
                setMembershipLoadingIds((prev) => {
                    const next = { ...prev };
                    delete next[channelId];
                    return next;
                });
            }
        },
        [dispatch, markChannelRead, membershipLoadingIds]
    );

    const leaveChannel = useCallback(
        async (channelId: string): Promise<boolean> => {
            if (!channelId || membershipLoadingIds[channelId]) return false;

            setMembershipLoadingIds((prev) => ({ ...prev, [channelId]: true }));
            try {
                const res = await communityService.leaveChannel(channelId);
                delete lastMarkedReadIdRef.current[channelId];
                setChannels((prev) =>
                    prev.map((ch) =>
                        ch.id === channelId
                            ? {
                                  ...ch,
                                  isJoined: res.isJoined ?? false,
                                  joinedAt: res.joinedAt ?? null,
                                  memberCount: res.memberCount ?? ch.memberCount,
                                  unreadCount: 0,
                              }
                            : ch
                    )
                );
                if (activeChannelIdRef.current === channelId) {
                    stopTyping();
                }
                return true;
            } catch (err) {
                dispatch(
                    showToast({
                        type: "error",
                        title: "Leave Failed",
                        message:
                            err instanceof Error
                                ? err.message
                                : "Could not leave this channel.",
                    })
                );
                return false;
            } finally {
                setMembershipLoadingIds((prev) => {
                    const next = { ...prev };
                    delete next[channelId];
                    return next;
                });
            }
        },
        [dispatch, membershipLoadingIds, stopTyping]
    );

    const editMessage = useCallback(
        async (messageId: string, input: EditCommunityMessageInput): Promise<boolean> => {
            try {
                const updated = await communityService.editMessage(messageId, input);
                setMessages((prev) =>
                    prev.map((m) => (m.id === messageId ? { ...m, ...updated } : m))
                );
                setPinnedMessages((prev) =>
                    prev.map((m) => (m.id === messageId ? { ...m, ...updated } : m))
                );
                return true;
            } catch (err) {
                handleChannelActionError(
                    err,
                    activeChannelIdRef.current,
                    "Edit Failed",
                    "Could not update message."
                );
                return false;
            }
        },
        [handleChannelActionError]
    );

    const deleteMessage = useCallback(
        async (messageId: string): Promise<boolean> => {
            try {
                await communityService.deleteMessage(messageId);
                setMessages((prev) =>
                    prev.map((m) =>
                        m.id === messageId
                            ? {
                                  ...m,
                                  isDeleted: true,
                                  body: "[This message was deleted]",
                                  attachmentUrls: [],
                                  isPinned: false,
                              }
                            : m
                    )
                );
                setPinnedMessages((prev) => prev.filter((m) => m.id !== messageId));
                return true;
            } catch (err) {
                handleChannelActionError(
                    err,
                    activeChannelIdRef.current,
                    "Delete Failed",
                    "Could not delete message."
                );
                return false;
            }
        },
        [handleChannelActionError]
    );

    const toggleReaction = useCallback(
        async (messageId: string, emoji: string) => {
            const target = messagesRef.current.find((m) => m.id === messageId);
            if (!target) return;

            const prevReactions = target.reactions ?? [];
            const existing = prevReactions.find((r) => r.emoji === emoji);

            let optimisticReactions: CommunityReactionDTO[];
            if (existing) {
                if (existing.reactedByMe) {
                    optimisticReactions =
                        existing.count <= 1
                            ? prevReactions.filter((r) => r.emoji !== emoji)
                            : prevReactions.map((r) =>
                                  r.emoji === emoji
                                      ? { ...r, count: r.count - 1, reactedByMe: false }
                                      : r
                              );
                } else {
                    optimisticReactions = prevReactions.map((r) =>
                        r.emoji === emoji
                            ? { ...r, count: r.count + 1, reactedByMe: true }
                            : r
                    );
                }
            } else {
                optimisticReactions = [
                    ...prevReactions,
                    { emoji, count: 1, reactedByMe: true },
                ];
            }

            setMessages((prev) =>
                prev.map((m) =>
                    m.id === messageId ? { ...m, reactions: optimisticReactions } : m
                )
            );

            try {
                const res = await communityService.toggleReaction(messageId, emoji);
                if (Array.isArray(res?.reactions)) {
                    setMessages((prev) =>
                        prev.map((m) =>
                            m.id === messageId ? { ...m, reactions: res.reactions } : m
                        )
                    );
                }
            } catch (err) {
                setMessages((prev) =>
                    prev.map((m) =>
                        m.id === messageId ? { ...m, reactions: prevReactions } : m
                    )
                );
                handleChannelActionError(
                    err,
                    target.channelId ?? activeChannelIdRef.current,
                    "Reaction Failed",
                    "Could not update reaction."
                );
            }
        },
        [handleChannelActionError]
    );

    const reportMessage = useCallback(
        async (
            messageId: string,
            payload: ReportMessageRequestDTO
        ): Promise<boolean> => {
            try {
                await communityService.reportMessage(messageId, payload);
                dispatch(
                    showToast({
                        type: "success",
                        title: "Report Submitted",
                        message: "Thank you. Our moderation team will review this message.",
                    })
                );
                return true;
            } catch (err) {
                handleChannelActionError(
                    err,
                    activeChannelIdRef.current,
                    "Report Failed",
                    "Could not submit report."
                );
                return false;
            }
        },
        [dispatch, handleChannelActionError]
    );

    const togglePinMessage = useCallback(
        async (messageId: string, isPinned: boolean): Promise<boolean> => {
            try {
                const updated = await adminCommunityService.pinMessage(
                    messageId,
                    isPinned
                );
                setMessages((prev) =>
                    prev.map((m) =>
                        m.id === messageId ? { ...m, ...updated, isPinned } : m
                    )
                );
                setPinnedMessages((prev) => {
                    if (isPinned) {
                        if (prev.some((m) => m.id === messageId)) {
                            return prev.map((m) =>
                                m.id === messageId ? { ...m, ...updated, isPinned: true } : m
                            );
                        }
                        return [{ ...updated, isPinned: true }, ...prev];
                    }
                    return prev.filter((m) => m.id !== messageId);
                });
                return true;
            } catch (err) {
                dispatch(
                    showToast({
                        type: "error",
                        title: "Pin Action Failed",
                        message:
                            err instanceof Error
                                ? err.message
                                : "Could not update pin state.",
                    })
                );
                return false;
            }
        },
        [dispatch]
    );

    const activeChannel = useMemo(
        () => channels.find((c) => c.id === activeChannelId) ?? null,
        [channels, activeChannelId]
    );

    const typingUsers = useMemo(
        () => Object.values(typingMap).map((t) => ({ userId: t.userId, name: t.name })),
        [typingMap]
    );

    return {
        channels,
        activeChannel,
        activeChannelId,
        messages,
        pinnedMessages,
        hasMore,
        onlineUsersCount,
        channelOnlineCount,
        moderation,
        disclaimer,
        wsStatus,
        typingUsers,
        scrollSignal,
        isLoadingChannels,
        isLoadingMessages,
        isLoadingOlder,
        channelsError,
        messagesError,
        rateLimitMessage,
        membershipLoadingIds,
        selectChannel,
        joinChannel,
        leaveChannel,
        refreshChannels: loadChannels,
        refreshMessages: () =>
            activeChannelId ? loadChannelMessages(activeChannelId) : Promise.resolve(),
        loadOlderMessages,
        sendMessage,
        editMessage,
        deleteMessage,
        toggleReaction,
        reportMessage,
        togglePinMessage,
        notifyTyping,
        stopTyping,
    };
}
