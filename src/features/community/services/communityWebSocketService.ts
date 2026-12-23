import { env } from "@/config/env";
import type {
    CommunityChannelDTO,
    CommunityMessageDTO,
    CommunityModerationStateDTO,
    CommunityWsChannelActivityData,
    CommunityWsChannelMembershipUpdatedData,
    CommunityWsChannelPresenceData,
    CommunityWsClientAction,
    CommunityWsMessageDeletedData,
    CommunityWsMessagePinnedData,
    CommunityWsPresenceData,
    CommunityWsReactionUpdatedData,
    CommunityWsServerMessage,
    CommunityWsTypingData,
} from "../types";

export type CommunityWsStatus = "disconnected" | "connecting" | "connected";

export interface CommunityWsCallbacks {
    onConnected?: (data: CommunityWsPresenceData, isReconnect: boolean) => void;
    onPresenceUpdate?: (data: CommunityWsPresenceData) => void;
    onChannelPresenceUpdate?: (data: CommunityWsChannelPresenceData) => void;
    onChannelMembershipUpdated?: (data: CommunityWsChannelMembershipUpdatedData) => void;
    onChannelActivity?: (data: CommunityWsChannelActivityData) => void;
    onChannelUpdated?: (channel: CommunityChannelDTO) => void;
    onMessageCreated?: (message: CommunityMessageDTO) => void;
    onMessageUpdated?: (message: CommunityMessageDTO) => void;
    onMessageDeleted?: (data: CommunityWsMessageDeletedData) => void;
    onMessagePinned?: (data: CommunityWsMessagePinnedData) => void;
    onReactionUpdated?: (data: CommunityWsReactionUpdatedData) => void;
    onTyping?: (data: CommunityWsTypingData) => void;
    onModerationUpdated?: (data: CommunityModerationStateDTO) => void;
    onStatusChange?: (status: CommunityWsStatus) => void;
}

const BASE_RECONNECT_DELAY_MS = 1000;
const MAX_RECONNECT_DELAY_MS = 30_000;
const HEARTBEAT_INTERVAL_MS = 30_000;

function unwrapEntity<T extends object>(
    data: T | Record<string, unknown>,
    key: string
): T {
    if (data && typeof data === "object" && key in data) {
        return (data as Record<string, T>)[key];
    }
    return data as T;
}

export class CommunityWebSocketClient {
    private ws: WebSocket | null = null;
    private callbacks: CommunityWsCallbacks;
    private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
    private heartbeatInterval: ReturnType<typeof setInterval> | null = null;
    private reconnectAttempts = 0;
    private isIntentionallyClosed = false;
    private hasConnectedOnce = false;
    private status: CommunityWsStatus = "disconnected";
    private activeChannelId: string | null = null;

    constructor(callbacks: CommunityWsCallbacks = {}) {
        this.callbacks = callbacks;
    }

    public updateCallbacks(callbacks: CommunityWsCallbacks): void {
        this.callbacks = callbacks;
    }

    public connect(): void {
        if (
            this.ws &&
            (this.ws.readyState === WebSocket.OPEN ||
                this.ws.readyState === WebSocket.CONNECTING)
        ) {
            return;
        }

        this.isIntentionallyClosed = false;
        this.clearReconnectTimeout();
        this.setStatus("connecting");

        try {
            const wsUrl = `${env.WS_URL}/ws/community`;
            const socket = new WebSocket(wsUrl);
            this.ws = socket;

            socket.onopen = () => {
                if (this.ws !== socket) return;
                const isReconnect = this.hasConnectedOnce;
                this.hasConnectedOnce = true;
                this.reconnectAttempts = 0;
                this.setStatus("connected");
                this.startHeartbeat();

                if (this.activeChannelId) {
                    this.sendAction({
                        action: "JOIN_CHANNEL",
                        channelId: this.activeChannelId,
                    });
                }

                if (isReconnect) {
                    this.callbacks.onConnected?.({ onlineUsersCount: 0 }, true);
                }
            };

            socket.onmessage = (event: MessageEvent<string>) => {
                try {
                    const parsed = JSON.parse(event.data) as CommunityWsServerMessage;
                    this.dispatchServerEvent(parsed);
                } catch {
                    // Ignore malformed frames
                }
            };

            socket.onclose = () => {
                if (this.ws === socket) {
                    this.ws = null;
                }
                this.stopHeartbeat();
                this.setStatus("disconnected");

                if (!this.isIntentionallyClosed) {
                    this.scheduleReconnect();
                }
            };

            socket.onerror = () => {
                // `onclose` handles reconnection
            };
        } catch {
            this.setStatus("disconnected");
            if (!this.isIntentionallyClosed) {
                this.scheduleReconnect();
            }
        }
    }

    public disconnect(): void {
        this.isIntentionallyClosed = true;
        this.hasConnectedOnce = false;
        this.reconnectAttempts = 0;
        this.activeChannelId = null;
        this.clearReconnectTimeout();
        this.stopHeartbeat();

        if (this.ws) {
            const socket = this.ws;
            this.ws = null;
            socket.onopen = null;
            socket.onmessage = null;
            socket.onerror = null;
            socket.onclose = null;
            if (
                socket.readyState === WebSocket.OPEN ||
                socket.readyState === WebSocket.CONNECTING
            ) {
                socket.close(1000, "Community closed");
            }
        }

        this.setStatus("disconnected");
    }

    public ensureConnected(): void {
        if (this.isIntentionallyClosed) return;
        if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
            this.reconnectAttempts = 0;
            this.connect();
        }
    }

    public joinChannel(channelId: string): void {
        if (this.activeChannelId && this.activeChannelId !== channelId) {
            this.sendAction({
                action: "LEAVE_CHANNEL",
                channelId: this.activeChannelId,
            });
        }
        this.activeChannelId = channelId;
        this.sendAction({ action: "JOIN_CHANNEL", channelId });
    }

    public leaveChannel(channelId: string): void {
        if (this.activeChannelId === channelId) {
            this.activeChannelId = null;
        }
        this.sendAction({ action: "LEAVE_CHANNEL", channelId });
    }

    public sendTypingStart(channelId: string): void {
        this.sendAction({ action: "TYPING_START", channelId });
    }

    public sendTypingStop(channelId: string): void {
        this.sendAction({ action: "TYPING_STOP", channelId });
    }

    private sendAction(payload: CommunityWsClientAction): void {
        if (this.ws?.readyState !== WebSocket.OPEN) return;
        try {
            this.ws.send(JSON.stringify(payload));
        } catch {
            // Socket transition handled by onclose
        }
    }

    private dispatchServerEvent(message: CommunityWsServerMessage): void {
        switch (message.type) {
            case "CONNECTED":
                this.callbacks.onConnected?.(message.data, false);
                break;
            case "PRESENCE_UPDATE":
                this.callbacks.onPresenceUpdate?.(message.data);
                break;
            case "CHANNEL_PRESENCE_UPDATE":
                this.callbacks.onChannelPresenceUpdate?.(message.data);
                break;
            case "CHANNEL_MEMBERSHIP_UPDATED":
                this.callbacks.onChannelMembershipUpdated?.(message.data);
                break;
            case "CHANNEL_ACTIVITY":
                this.callbacks.onChannelActivity?.(message.data);
                break;
            case "CHANNEL_UPDATED":
                this.callbacks.onChannelUpdated?.(
                    unwrapEntity<CommunityChannelDTO>(message.data, "channel")
                );
                break;
            case "MESSAGE_CREATED":
                this.callbacks.onMessageCreated?.(
                    unwrapEntity<CommunityMessageDTO>(message.data, "message")
                );
                break;
            case "MESSAGE_UPDATED":
                this.callbacks.onMessageUpdated?.(
                    unwrapEntity<CommunityMessageDTO>(message.data, "message")
                );
                break;
            case "MESSAGE_DELETED":
                this.callbacks.onMessageDeleted?.(message.data);
                break;
            case "MESSAGE_PINNED":
                this.callbacks.onMessagePinned?.(message.data);
                break;
            case "REACTION_UPDATED":
                this.callbacks.onReactionUpdated?.(message.data);
                break;
            case "TYPING":
                this.callbacks.onTyping?.(message.data);
                break;
            case "MODERATION_UPDATED":
                this.callbacks.onModerationUpdated?.(message.data);
                break;
            case "PONG":
            default:
                break;
        }
    }

    private setStatus(nextStatus: CommunityWsStatus): void {
        if (this.status === nextStatus) return;
        this.status = nextStatus;
        this.callbacks.onStatusChange?.(nextStatus);
    }

    private scheduleReconnect(): void {
        this.clearReconnectTimeout();
        const exponentialDelay = Math.min(
            MAX_RECONNECT_DELAY_MS,
            BASE_RECONNECT_DELAY_MS * Math.pow(2, this.reconnectAttempts)
        );
        const jitter = Math.random() * 1000;
        const delay = Math.min(MAX_RECONNECT_DELAY_MS, exponentialDelay + jitter);
        this.reconnectAttempts += 1;

        this.reconnectTimeout = setTimeout(() => {
            this.reconnectTimeout = null;
            if (!this.isIntentionallyClosed) {
                this.connect();
            }
        }, delay);
    }

    private clearReconnectTimeout(): void {
        if (this.reconnectTimeout !== null) {
            clearTimeout(this.reconnectTimeout);
            this.reconnectTimeout = null;
        }
    }

    private startHeartbeat(): void {
        this.stopHeartbeat();
        this.heartbeatInterval = setInterval(() => {
            this.sendAction({ action: "ping" });
        }, HEARTBEAT_INTERVAL_MS);
    }

    private stopHeartbeat(): void {
        if (this.heartbeatInterval !== null) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
    }
}
