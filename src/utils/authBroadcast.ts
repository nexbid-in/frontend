export type AuthSyncEventType = "LOGOUT" | "ACCOUNT_BLOCKED" | "LOGIN";

export interface AuthSyncPayload {
    type: AuthSyncEventType;
    timestamp: number;
    senderId: string;
}

const CHANNEL_NAME = "nexbid_auth_sync";
const STORAGE_KEY = "nexbid_auth_sync_event";
const TAB_INSTANCE_ID = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export function broadcastAuthEvent(type: AuthSyncEventType): void {
    if (typeof window === "undefined") return;

    const payload: AuthSyncPayload = {
        type,
        timestamp: Date.now(),
        senderId: TAB_INSTANCE_ID,
    };

    try {
        if (typeof BroadcastChannel !== "undefined") {
            const channel = new BroadcastChannel(CHANNEL_NAME);
            channel.postMessage(payload);
            channel.close();
        }
    } catch {
        // Fallback to localStorage storage event below
    }

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        localStorage.removeItem(STORAGE_KEY);
    } catch {
        // Ignore storage quota / privacy mode restrictions
    }
}

export function subscribeAuthSync(
    onEvent: (event: AuthSyncPayload) => void
): () => void {
    if (typeof window === "undefined") {
        return () => {};
    }

    let lastHandledTimestamp = 0;

    const handlePayload = (payload: AuthSyncPayload | null | undefined) => {
        if (!payload || payload.senderId === TAB_INSTANCE_ID) return;
        if (payload.timestamp <= lastHandledTimestamp) return;
        lastHandledTimestamp = payload.timestamp;
        onEvent(payload);
    };

    let channel: BroadcastChannel | null = null;
    try {
        if (typeof BroadcastChannel !== "undefined") {
            channel = new BroadcastChannel(CHANNEL_NAME);
            channel.onmessage = (event: MessageEvent<AuthSyncPayload>) => {
                handlePayload(event.data);
            };
        }
    } catch {
        channel = null;
    }

    const handleStorage = (event: StorageEvent) => {
        if (event.key !== STORAGE_KEY || !event.newValue) return;
        try {
            const parsed = JSON.parse(event.newValue) as AuthSyncPayload;
            handlePayload(parsed);
        } catch {
            // Ignore malformed sync payloads
        }
    };

    window.addEventListener("storage", handleStorage);

    return () => {
        window.removeEventListener("storage", handleStorage);
        try {
            channel?.close();
        } catch {
            // Ignore close errors
        }
    };
}
