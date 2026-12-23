import { useCallback, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ConfirmModal, Toast } from "@/components/ui";
import { APP_ROUTES } from "@/constants/routes";
import { useClickOutside, useEscapeKey, useSignOut } from "@/hooks";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { hideToast } from "@/store/uiSlice";
import { ImageLightboxModal } from "@/features/tickets/components/ImageLightboxModal";
import { ChannelSidebar } from "../components/ChannelSidebar";
import { CommunityHeader } from "../components/CommunityHeader";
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
        membershipLoadingIds,
        selectChannel,
        joinChannel,
        leaveChannel,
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
    const [isChannelMenuOpen, setIsChannelMenuOpen] = useState(false);
    const [channelToLeave, setChannelToLeave] = useState<{
        id: string;
        name: string;
    } | null>(null);
    const channelMenuRef = useRef<HTMLDivElement>(null);

    const closeChannelMenu = useCallback(() => setIsChannelMenuOpen(false), []);
    useClickOutside(channelMenuRef, isChannelMenuOpen, closeChannelMenu);
    useEscapeKey(isChannelMenuOpen, closeChannelMenu);

    const handleSelectChannel = useCallback(
        (channelId: string) => {
            setReplyingTo(null);
            setIsChannelMenuOpen(false);
            selectChannel(channelId);
        },
        [selectChannel]
    );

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
                onlineUsersCount={onlineUsersCount}
                wsStatus={wsStatus}
                isBanned={moderation.isBanned}
                onOpenMobileChannels={() => setIsMobileChannelsOpen(true)}
                onRequestSignOut={() => setShowSignOutModal(true)}
            />

            <div className="flex flex-1 min-h-0 overflow-hidden p-2.5 gap-2.5 w-full max-w-7xl mx-auto">
                {moderation.isBanned ? (
                    <main className="flex-1 flex items-center justify-center bg-dash-panel border border-dash-border rounded-xl p-6 shadow-sm">
                        <div className="max-w-md w-full rounded-2xl bg-dash-panel-2/70 border border-rose-500/30 p-7 text-center space-y-4 shadow-xl">
                            <div className="w-12 h-12 rounded-2xl bg-rose-500/12 border border-rose-500/25 text-rose-400 flex items-center justify-center mx-auto">
                                <svg
                                    className="w-6 h-6"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    strokeWidth="2"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M18.364 18.364A9 9 0 0 0 5.636 5.636m12.728 12.728A9 9 0 0 1 5.636 5.636m12.728 12.728L5.636 5.636"
                                    />
                                </svg>
                            </div>

                            <div className="space-y-1.5">
                                <h2 className="text-base font-semibold text-dash-text">
                                    Community Access Restricted
                                </h2>
                                <p className="text-xs text-dash-text-muted leading-relaxed">
                                    You have been banned from participating in NexBid
                                    Community Chat by an administrator.
                                </p>
                            </div>

                            {moderation.reason && (
                                <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-left">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-400">
                                        Reason
                                    </p>
                                    <p className="text-xs text-rose-200/90 mt-0.5 break-words">
                                        {moderation.reason}
                                    </p>
                                </div>
                            )}

                            <div className="flex items-center justify-center gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => void refreshChannels()}
                                    className="px-3.5 py-2 rounded-xl bg-dash-panel hover:bg-dash-panel-3 border border-dash-border text-xs font-medium text-dash-text transition-colors cursor-pointer"
                                >
                                    Check Access
                                </button>
                                <Link
                                    to={APP_ROUTES.USER.DASHBOARD}
                                    className="px-4 py-2 rounded-xl bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors"
                                >
                                    Back to Dashboard
                                </Link>
                            </div>
                        </div>
                    </main>
                ) : (
                    <>
                        <ChannelSidebar
                            channels={channels}
                            activeChannelId={activeChannelId}
                            isLoading={isLoadingChannels}
                            error={channelsError}
                            isMobileOpen={isMobileChannelsOpen}
                            onCloseMobile={() => setIsMobileChannelsOpen(false)}
                            onSelectChannel={handleSelectChannel}
                            onRetry={() => void refreshChannels()}
                        />

                        <main className="flex-1 flex flex-col min-w-0 bg-dash-panel border border-dash-border rounded-xl overflow-hidden shadow-sm">
                            {!activeChannel ? (
                                <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 text-center">
                                    <div className="max-w-md w-full space-y-5">
                                        <div className="w-16 h-16 rounded-2xl bg-primary-green/12 border border-primary-green/25 text-primary-green flex items-center justify-center mx-auto shadow-sm">
                                            <svg
                                                className="w-8 h-8"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                                strokeWidth="1.8"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 0 1-.825-.242m9.345-8.334a2.126 2.126 0 0 0-.476-.095 48.64 48.64 0 0 0-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0 0 11.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155"
                                                />
                                            </svg>
                                        </div>

                                        <div className="space-y-2">
                                            <h2 className="text-lg font-semibold text-dash-text">
                                                Welcome to nexbid Community
                                            </h2>
                                            <p className="text-xs text-dash-text-muted leading-relaxed">
                                                Select a channel from the sidebar to join live
                                                market discussions, share setups, and read
                                                official platform updates.
                                            </p>
                                        </div>

                                        {channels.length > 0 && (
                                            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                                                {channels.slice(0, 4).map((ch) => (
                                                    <button
                                                        key={ch.id}
                                                        type="button"
                                                        onClick={() =>
                                                            handleSelectChannel(ch.id)
                                                        }
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-dash-panel-2 hover:bg-dash-panel-3 border border-dash-border hover:border-primary-green/45 text-xs font-medium text-dash-text transition-colors cursor-pointer"
                                                    >
                                                        <span className="text-primary-green font-semibold">
                                                            {ch.type === "ANNOUNCEMENT"
                                                                ? "📢"
                                                                : "#"}
                                                        </span>
                                                        <span>{ch.name}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        <div className="md:hidden pt-1">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setIsMobileChannelsOpen(true)
                                                }
                                                className="px-4 py-2 rounded-xl bg-primary-green hover:bg-primary-green-hover text-white text-xs font-semibold transition-colors cursor-pointer"
                                            >
                                                Browse Channels
                                            </button>
                                        </div>

                                        {disclaimer && (
                                            <p className="text-[11px] text-dash-text-muted/80 pt-2 border-t border-dash-border/60">
                                                {disclaimer}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div className="h-[56px] shrink-0 px-4 bg-dash-panel border-b border-dash-border flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <div
                                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 font-bold text-sm ${
                                                    activeChannel.type === "ANNOUNCEMENT"
                                                        ? "bg-amber-500/15 text-amber-400"
                                                        : "bg-primary-green/15 text-primary-green"
                                                }`}
                                            >
                                                {activeChannel.type === "ANNOUNCEMENT" ? (
                                                    <svg
                                                        className="w-4 h-4"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                        strokeWidth="2"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 1 1 0-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38c-.551.318-1.26.117-1.527-.461a20.845 20.845 0 0 1-1.44-4.282m3.102.069a18.03 18.03 0 0 1-.59-4.59c0-1.586.205-3.124.59-4.59m0 9.18a23.848 23.848 0 0 1 8.835 2.535M10.34 6.66a23.847 23.847 0 0 0 8.835-2.535m0 0A23.74 23.74 0 0 0 18.795 3m.38 1.125a23.91 23.91 0 0 1 1.014 5.395m-1.014 8.855c-.118.38-.245.754-.38 1.125m.38-1.125a23.91 23.91 0 0 0 1.014-5.395m0-3.46c.495.413.811 1.035.811 1.73 0 .695-.316 1.317-.811 1.73m0-3.46a24.347 24.347 0 0 1 0 3.46"
                                                        />
                                                    </svg>
                                                ) : (
                                                    "#"
                                                )}
                                            </div>

                                            <div className="min-w-0">
                                                <h2 className="text-sm font-semibold text-dash-text truncate">
                                                    {activeChannel.name}
                                                </h2>
                                                {activeChannel.description && (
                                                    <p className="text-[11px] text-dash-text-muted truncate">
                                                        {activeChannel.description}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-dash-panel-2 border border-dash-border text-[11px] text-dash-text-muted tabular-nums">
                                                <span className="w-1.5 h-1.5 rounded-full bg-primary-green" />
                                                <span>
                                                    {activeChannel.memberCount ?? 0}{" "}
                                                    {(activeChannel.memberCount ?? 0) === 1
                                                        ? "member"
                                                        : "members"}{" "}
                                                    • {channelOnlineCount} online
                                                </span>
                                            </span>

                                            {activeChannel.isJoined && (
                                                <div className="relative" ref={channelMenuRef}>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setIsChannelMenuOpen(
                                                                (prev) => !prev
                                                            )
                                                        }
                                                        aria-label="Channel options"
                                                        aria-expanded={isChannelMenuOpen}
                                                        aria-haspopup="menu"
                                                        className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                                                            isChannelMenuOpen
                                                                ? "bg-dash-panel-2 text-dash-text"
                                                                : "text-dash-text/85 hover:text-dash-text hover:bg-dash-panel-2"
                                                        }`}
                                                    >
                                                        <svg
                                                            className="w-5 h-5"
                                                            fill="currentColor"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <circle cx="12" cy="5.5" r="2" />
                                                            <circle cx="12" cy="12" r="2" />
                                                            <circle cx="12" cy="18.5" r="2" />
                                                        </svg>
                                                    </button>

                                                    {isChannelMenuOpen && (
                                                        <div
                                                            role="menu"
                                                            className="absolute right-0 top-full mt-1.5 z-30 w-44 rounded-xl bg-dash-panel border border-dash-border shadow-2xl p-1.5 animate-in fade-in zoom-in-95 duration-100"
                                                        >
                                                            <button
                                                                type="button"
                                                                role="menuitem"
                                                                disabled={Boolean(
                                                                    membershipLoadingIds[
                                                                        activeChannel.id
                                                                    ]
                                                                )}
                                                                onClick={() => {
                                                                    setIsChannelMenuOpen(
                                                                        false
                                                                    );
                                                                    setChannelToLeave({
                                                                        id: activeChannel.id,
                                                                        name: activeChannel.name,
                                                                    });
                                                                }}
                                                                className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 transition-colors disabled:opacity-50 cursor-pointer"
                                                            >
                                                                <svg
                                                                    className="w-3.5 h-3.5 shrink-0"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    viewBox="0 0 24 24"
                                                                    strokeWidth="2"
                                                                >
                                                                    <path
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                        d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"
                                                                    />
                                                                </svg>
                                                                <span>
                                                                    {membershipLoadingIds[
                                                                        activeChannel.id
                                                                    ]
                                                                        ? "Leaving..."
                                                                        : "Leave channel"}
                                                                </span>
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <PinnedMessagesBar
                                        pinnedMessages={pinnedMessages}
                                        isAdmin={isAdmin}
                                        onUnpin={(messageId) =>
                                            void togglePinMessage(messageId, false)
                                        }
                                        onJumpToMessage={handleJumpToMessage}
                                    />

                                    <MessageThread
                                        channel={activeChannel}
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
                                        onToggleReaction={(id, emoji) =>
                                            void toggleReaction(id, emoji)
                                        }
                                        onTogglePin={
                                            isAdmin
                                                ? (msg) =>
                                                      void togglePinMessage(
                                                          msg.id,
                                                          !msg.isPinned
                                                      )
                                                : undefined
                                        }
                                        onReport={(msg) => setMessageToReport(msg)}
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
                                        onPreviewImage={(url) => setLightboxImageUrl(url)}
                                        isJoining={Boolean(
                                            membershipLoadingIds[activeChannel.id]
                                        )}
                                        onJoinChannel={() =>
                                            void joinChannel(activeChannel.id)
                                        }
                                    />
                                </>
                            )}
                        </main>
                    </>
                )}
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
                isOpen={Boolean(channelToLeave)}
                title={`Leave #${channelToLeave?.name ?? "channel"}`}
                message={`Are you sure you want to leave #${
                    channelToLeave?.name ?? "this channel"
                }? You can rejoin anytime from the channel list.`}
                confirmText="Leave Channel"
                cancelText="Cancel"
                confirmButtonVariant="danger"
                onConfirm={() => {
                    if (channelToLeave) {
                        const targetId = channelToLeave.id;
                        setChannelToLeave(null);
                        void leaveChannel(targetId);
                    }
                }}
                onCancel={() => setChannelToLeave(null)}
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
