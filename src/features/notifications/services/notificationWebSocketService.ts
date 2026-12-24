import { env } from "@/config/env";
import type {
    NotificationItem,
    NotificationWsServerMessage,
    SupportTicketUpdatedEvent,
} from "../types";

export type NotificationWsStatus = "disconnected" | "connecting" | "connected";

interface NotificationWsCallbacks {
    onNotification: (notification: NotificationItem) => void;
    onSupportTicketUpdated?: (payload: SupportTicketUpdatedEvent) => void;
    onConnected?: (isReconnect: boolean) => void;
    onStatusChange?: (status: NotificationWsStatus) => void;
}

const BASE_RECONNECT_DELAY_MS = 1000;
const MAX_RECONNECT_DELAY_MS = 30_000;
const HEARTBEAT_INTERVAL_MS = 30_000;

export class NotificationWebSocketClient {
    private ws: WebSocket | null = null;
    private callbacks: NotificationWsCallbacks;
    private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
    private heartbeatInterval: ReturnType<typeof setInterval> | null = null;
    private reconnectAttempts = 0;
    private isIntentionallyClosed = false;
    private hasConnectedOnce = false;
    private status: NotificationWsStatus = "disconnected";

    constructor(callbacks: NotificationWsCallbacks) {
        this.callbacks = callbacks;
    }

    public updateCallbacks(callbacks: NotificationWsCallbacks): void {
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
            const wsUrl = `${env.WS_URL}/ws/notifications`;
            const socket = new WebSocket(wsUrl);
            this.ws = socket;

            socket.onopen = () => {
                if (this.ws !== socket) return;
                const isReconnect = this.hasConnectedOnce;
                this.hasConnectedOnce = true;
                this.reconnectAttempts = 0;
                this.setStatus("connected");
                this.startHeartbeat();
                this.callbacks.onConnected?.(isReconnect);
            };

            socket.onmessage = (event: MessageEvent<string>) => {
                try {
                    const parsed = JSON.parse(event.data) as NotificationWsServerMessage;
                    if (parsed.type === "NOTIFICATION" && parsed.data) {
                        this.callbacks.onNotification(parsed.data);
                    } else if (parsed.type === "SUPPORT_TICKET_UPDATED" && parsed.data) {
                        this.callbacks.onSupportTicketUpdated?.(parsed.data);
                    }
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
                // `onclose` will fire after `onerror` and handle reconnection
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
                socket.close(1000, "User signed out");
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

    private setStatus(nextStatus: NotificationWsStatus): void {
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
            if (this.ws?.readyState === WebSocket.OPEN) {
                try {
                    this.ws.send(JSON.stringify({ action: "ping" }));
                } catch {
                    // Socket will transition to closed if send fails
                }
            }
        }, HEARTBEAT_INTERVAL_MS);
    }

    private stopHeartbeat(): void {
        if (this.heartbeatInterval !== null) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
    }
}
