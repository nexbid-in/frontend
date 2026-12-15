import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ConfirmModal, Toast } from "@/components/ui";
import { APP_ROUTES } from "@/constants/routes";
import { useSignOut } from "@/hooks";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { hideToast } from "@/store/uiSlice";
import { ImageLightboxModal } from "@/features/tickets/components/ImageLightboxModal";
import { ChannelSidebar } from "../components/ChannelSidebar";
import { CommunityHeader } from "../components/CommunityHeader";
import { DisclaimerBanner } from "../components/DisclaimerBanner";
import { MessageComposer } from "../components/MessageComposer";
import { MessageThread } from "../components/MessageThread";
import { PinnedMessagesBar } from "../components/PinnedMessagesBar";
import { ReportMessageModal } from "../components/ReportMessageModal";
import { useCommunityChat } from "../hooks/useCommunityChat";
import type { CommunityMessageDTO, ReportMessageRequestDTO } from "../types";

export function CommunityPage() {
    const [searchParams] = useSearchParams();
    const initialChannelId = searchParams.get("channelId");

    const dispatch = useAppDispatch();
    const user = useAppSelector((state) => state.auth.user);
    const theme = useAppSelector((state) => state.ui.theme);
    const toast = useAppSelector((state) => state.ui.toast);
    const { signOut } = useSignOut();

    const isAdmin = user?.role === "ADMIN";

    const {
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
        selectChannel,
        refreshChannels,
        refreshMessages,
        loadOlderMessages,
        sendMessage,
        editMessage,
        deleteMessage,
        toggleReaction,
        reportMessage,
        togglePinMessage,
        notifyTyping,
    } = useCommunityChat({
        currentUserId: user?.id,
        initialChannelId,
    });

    const [isMobileChannelsOpen, setIsMobileChannelsOpen] = useState(false);
    const [replyingTo, setReplyingTo] = useState<CommunityMessageDTO | null>(null);
    const [messageToDelete, setMessageToDelete] = useState<CommunityMessageDTO | null>(
        null
    );
    const [messageToReport, setMessageToReport] = useState<CommunityMessageDTO | null>(
        null
    );
    const [isReporting, setIsReporting] = useState(false);
    const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
    const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
    const [showSignOutModal, setShowSignOutModal] = useState(false);

    const handleSelectChannel = useCallback(
        (channelId: string) => {
            setReplyingTo(null);
            selectChannel(channelId);
        },
        [selectChannel]
    );

    const handleSymbolClick = useCallback((symbol: string) => {
        const cleanSymbol = symbol.trim().toUpperCase();
        if (!cleanSymbol) return;
        const url = `${APP_ROUTES.USER.WATCHLIST}?symbol=${encodeURIComponent(cleanSymbol)}`;
        window.open(url, "_blank", "noopener,noreferrer");
    }, []);

    const handleJumpToMessage = useCallback((messageId: string) => {
        const el = document.getElementById(`community-msg-${messageId}`);
        if (!el) return;
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        setHighlightedMessageId(messageId);
        setTimeout(() => {
            setHighlightedMessageId((curr) => (curr === messageId ? null : curr));
        }, 2000);
    }, []);

    const handleConfirmDelete = async () => {
        if (!messageToDelete) return;
        const targetId = messageToDelete.id;
        setMessageToDelete(null);
        await deleteMessage(targetId);
    };

    const handleSubmitReport = async (payload: ReportMessageRequestDTO) => {
        if (!messageToReport) return;
        setIsReporting(true);
        const ok = await reportMessage(messageToReport.id, payload);
        setIsReporting(false);
        if (ok) {
            setMessageToReport(null);
        }
    };

    return (
        <div
            className="dashboard-root flex flex-col h-screen overflow-hidden bg-dash-bg text-dash-text font-sans"
            data-theme={theme}
        >
            <CommunityHeader
                activeChannel={activeChannel}
                onlineUsersCount={onlineUsersCount}
                channelOnlineCount={channelOnlineCount}
                wsStatus={wsStatus}
                onOpenMobileChannels={() => setIsMobileChannelsOpen(true)}
                onRequestSignOut={() => setShowSignOutModal(true)}
            />

            <DisclaimerBanner disclaimer={disclaimer} />

            <div className="flex flex-1 min-h-0 overflow-hidden">
                <ChannelSidebar
                    channels={channels}
                    activeChannelId={activeChannelId}
                    onlineUsersCount={onlineUsersCount}
                    isLoading={isLoadingChannels}
                    error={channelsError}
                    isMobileOpen={isMobileChannelsOpen}
                    onCloseMobile={() => setIsMobileChannelsOpen(false)}
                    onSelectChannel={handleSelectChannel}
                    onRetry={() => void refreshChannels()}
                />

                <main className="flex-1 flex flex-col min-w-0 bg-dash-bg">
                    {activeChannel && (
                        <div className="px-4 py-2 bg-dash-panel/70 border-b border-dash-border flex items-center justify-between gap-3 shrink-0 sm:hidden">
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-dash-text truncate">
                                    #{activeChannel.name}
                                </p>
                                {activeChannel.description && (
                                    <p className="text-[11px] text-dash-text-muted truncate">
                                        {activeChannel.description}
                                    </p>
                                )}
                            </div>
                            <span className="text-[11px] text-dash-text-muted shrink-0">
                                {channelOnlineCount} online
                            </span>
                        </div>
                    )}

                    {activeChannel?.description && (
                        <div className="hidden sm:flex px-4 py-1.5 bg-dash-panel/40 border-b border-dash-border/70 items-center justify-between text-[11px] text-dash-text-muted shrink-0">
                            <span className="truncate">{activeChannel.description}</span>
                        </div>
                    )}

                    <PinnedMessagesBar
                        pinnedMessages={pinnedMessages}
                        isAdmin={isAdmin}
                        onUnpin={(messageId) => void togglePinMessage(messageId, false)}
                        onJumpToMessage={handleJumpToMessage}
                    />

                    <MessageThread
                        messages={messages}
                        currentUserId={user?.id}
                        isCurrentUserAdmin={isAdmin}
                        isLoading={isLoadingMessages}
                        isLoadingOlder={isLoadingOlder}
                        hasMore={hasMore}
                        error={messagesError}
                        typingUsers={typingUsers}
                        scrollSignal={scrollSignal}
                        highlightedMessageId={highlightedMessageId}
                        onLoadOlder={loadOlderMessages}
                        onRetry={() => void refreshMessages()}
                        onReply={(msg) => setReplyingTo(msg)}
                        onEdit={editMessage}
                        onDelete={(msg) => setMessageToDelete(msg)}
                        onToggleReaction={(id, emoji) => void toggleReaction(id, emoji)}
                        onTogglePin={
                            isAdmin
                                ? (msg) => void togglePinMessage(msg.id, !msg.isPinned)
                                : undefined
                        }
                        onReport={(msg) => setMessageToReport(msg)}
                        onSymbolClick={handleSymbolClick}
                        onImageClick={(url) => setLightboxImageUrl(url)}
                        onJumpToMessage={handleJumpToMessage}
                    />

                    <MessageComposer
                        channel={activeChannel}
                        moderation={moderation}
                        isAdmin={isAdmin}
                        replyingTo={replyingTo}
                        rateLimitMessage={rateLimitMessage}
                        onCancelReply={() => setReplyingTo(null)}
                        onSendMessage={sendMessage}
                        onTyping={notifyTyping}
                    />
                </main>
            </div>

            {toast && (
                <Toast
                    title={toast.title}
                    message={toast.message}
                    type={toast.type}
                    duration={toast.duration}
                    onClose={() => dispatch(hideToast())}
                />
            )}

            <ImageLightboxModal
                imageUrl={lightboxImageUrl}
                onClose={() => setLightboxImageUrl(null)}
                variant="dash"
            />

            <ReportMessageModal
                isOpen={Boolean(messageToReport)}
                messagePreview={messageToReport?.body ?? ""}
                isSubmitting={isReporting}
                onClose={() => setMessageToReport(null)}
                onSubmit={handleSubmitReport}
            />

            <ConfirmModal
                isOpen={Boolean(messageToDelete)}
                title="Delete Message"
                message="Are you sure you want to delete this message? This action cannot be undone."
                confirmText="Delete"
                cancelText="Cancel"
                confirmButtonVariant="danger"
                onConfirm={() => void handleConfirmDelete()}
                onCancel={() => setMessageToDelete(null)}
            />

            <ConfirmModal
                isOpen={showSignOutModal}
                title="Confirm Sign Out"
                message="Are you sure you want to sign out of your account?"
                confirmText="Sign Out"
                cancelText="Cancel"
                confirmButtonVariant="danger"
                onConfirm={() => {
                    setShowSignOutModal(false);
                    void signOut();
                }}
                onCancel={() => setShowSignOutModal(false)}
            />
        </div>
    );
}
