import { useMemo, useState, type FC, type FormEvent } from "react";
import { ModalCloseButton, ModalShell, UserAvatar } from "@/components/ui";
import { formatDateTimeINR } from "@/utils";
import type {
    AdminUserModerationRequestDTO,
    CommunityModerationAction,
    CommunityModerationStateDTO,
} from "@/features/community";

export interface ModerateTargetUser {
    id: string;
    name: string;
    email?: string;
    profileImage?: string | null;
    firstName?: string;
    lastName?: string;
    moderation?: CommunityModerationStateDTO;
}

interface ModerateUserModalProps {
    isOpen: boolean;
    targetUser: ModerateTargetUser | null;
    isSubmitting: boolean;
    onClose: () => void;
    onSubmit: (
        userId: string,
        payload: AdminUserModerationRequestDTO
    ) => Promise<void>;
}

interface ActionMeta {
    value: CommunityModerationAction;
    label: string;
    description: string;
    activeClass: string;
    submitLabel: string;
    submitClass: string;
}

const ACTION_META: Record<CommunityModerationAction, ActionMeta> = {
    MUTE: {
        value: "MUTE",
        label: "Mute Member",
        description: "Temporarily restrict posting & reactions",
        activeClass: "bg-amber-500/12 border-amber-500/50 text-amber-400",
        submitLabel: "Mute Member",
        submitClass: "bg-amber-500 hover:bg-amber-600 text-black font-semibold",
    },
    UNMUTE: {
        value: "UNMUTE",
        label: "Unmute Member",
        description: "Lift active mute and restore posting",
        activeClass: "bg-primary-green/12 border-primary-green/50 text-primary-green",
        submitLabel: "Unmute Member",
        submitClass: "bg-primary-green hover:bg-primary-green-hover text-white font-semibold",
    },
    BAN: {
        value: "BAN",
        label: "Ban from Community",
        description: "Indefinitely block community chat access",
        activeClass: "bg-rose-500/12 border-rose-500/50 text-rose-400",
        submitLabel: "Ban Member",
        submitClass: "bg-rose-600 hover:bg-rose-700 text-white font-semibold",
    },
    UNBAN: {
        value: "UNBAN",
        label: "Unban Member",
        description: "Restore full community chat access",
        activeClass: "bg-primary-green/12 border-primary-green/50 text-primary-green",
        submitLabel: "Unban Member",
        submitClass: "bg-primary-green hover:bg-primary-green-hover text-white font-semibold",
    },
};

const MUTE_PRESETS = [
    { minutes: 15, label: "15m" },
    { minutes: 60, label: "1h" },
    { minutes: 360, label: "6h" },
    { minutes: 1440, label: "24h" },
    { minutes: 10080, label: "7d" },
] as const;

const MODERATION_REASON_PRESETS = [
    {
        label: "Spam / Flooding",
        value: "Repeated spam or message flooding in community channels.",
    },
    {
        label: "Pump & Dump",
        value: "Promoting pump-and-dump schemes or market manipulation.",
    },
    {
        label: "Unsolicited Advice",
        value: "Posting unauthorized financial advice or paid signal links.",
    },
    {
        label: "Abuse / Harassment",
        value: "Abusive language, harassment, or disrespect toward members.",
    },
    {
        label: "Scam / Phishing",
        value: "Sharing suspicious links, scams, or phishing attempts.",
    },
] as const;

const ModerateUserFormBody: FC<{
    targetUser: ModerateTargetUser;
    isSubmitting: boolean;
    onClose: () => void;
    onSubmit: (
        userId: string,
        payload: AdminUserModerationRequestDTO
    ) => Promise<void>;
}> = ({ targetUser, isSubmitting, onClose, onSubmit }) => {
    const moderation = targetUser.moderation;
    const isBanned = Boolean(moderation?.isBanned);
    const isMuted = Boolean(moderation?.isMuted && !isBanned);

    const availableActions = useMemo<CommunityModerationAction[]>(() => {
        if (isBanned) return ["UNBAN"];
        if (isMuted) return ["UNMUTE", "MUTE", "BAN"];
        return ["MUTE", "BAN"];
    }, [isBanned, isMuted]);

    const defaultAction: CommunityModerationAction = isBanned
        ? "UNBAN"
        : isMuted
        ? "UNMUTE"
        : "MUTE";

    const [action, setAction] = useState<CommunityModerationAction>(defaultAction);
    const [muteDurationMinutes, setMuteDurationMinutes] = useState(60);
    const [reason, setReason] = useState("");

    const activeMeta = ACTION_META[action];

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        await onSubmit(targetUser.id, {
            action,
            muteDurationMinutes:
                action === "MUTE"
                    ? Math.max(1, Number(muteDurationMinutes) || 60)
                    : undefined,
            reason:
                action === "MUTE" || action === "BAN"
                    ? reason.trim() || undefined
                    : undefined,
        });
    };

    return (
        <form onSubmit={handleSubmit}>
            {/* Header with Member Identity */}
            <div className="px-5 py-4 border-b border-border-muted flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar
                        src={targetUser.profileImage}
                        firstName={targetUser.firstName ?? targetUser.name}
                        lastName={targetUser.lastName}
                        size="md"
                    />
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-text-primary truncate">
                                {targetUser.name}
                            </h3>
                            <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                                    isBanned
                                        ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
                                        : isMuted
                                        ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                                        : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                }`}
                            >
                                {isBanned ? "Banned" : isMuted ? "Muted" : "Active"}
                            </span>
                        </div>
                        {targetUser.email && (
                            <p className="text-xs text-text-secondary truncate mt-0.5">
                                {targetUser.email}
                            </p>
                        )}
                    </div>
                </div>
                <ModalCloseButton
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-panel-2 transition-colors cursor-pointer shrink-0"
                />
            </div>

            <div className="p-5 space-y-4 text-xs">
                {/* Current Community Moderation Status Banner */}
                {isBanned ? (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 space-y-1">
                        <div className="flex items-center gap-2 font-semibold text-rose-400">
                            <svg
                                className="w-4 h-4 shrink-0"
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
                            <span>Currently banned from Community Chat</span>
                        </div>
                        {moderation?.bannedAt && (
                            <p className="text-[11px] text-rose-300/80 pl-6">
                                Banned on {formatDateTimeINR(moderation.bannedAt)}
                            </p>
                        )}
                        {moderation?.reason && (
                            <p className="text-[11px] text-rose-200/90 pl-6">
                                Reason: {moderation.reason}
                            </p>
                        )}
                    </div>
                ) : isMuted ? (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 space-y-1">
                        <div className="flex items-center gap-2 font-semibold text-amber-400">
                            <svg
                                className="w-4 h-4 shrink-0"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="2"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                                />
                            </svg>
                            <span>
                                Currently muted
                                {moderation?.mutedUntil
                                    ? ` until ${formatDateTimeINR(moderation.mutedUntil)}`
                                    : ""}
                            </span>
                        </div>
                        {moderation?.reason && (
                            <p className="text-[11px] text-amber-200/90 pl-6">
                                Reason: {moderation.reason}
                            </p>
                        )}
                    </div>
                ) : (
                    <div className="px-3 py-2.5 rounded-xl bg-panel-2/70 border border-border-muted flex items-center gap-2 text-text-secondary">
                        <span className="w-2 h-2 rounded-full bg-primary-green shrink-0" />
                        <span>
                            Community access is active. Choose an action below to restrict
                            this member.
                        </span>
                    </div>
                )}

                {/* Contextual Action Selection */}
                <div className="space-y-2">
                    <label className="block font-semibold text-text-primary">
                        Moderation Action
                    </label>
                    <div className="space-y-2">
                        {availableActions.map((actionKey) => {
                            const meta = ACTION_META[actionKey];
                            const isSelected = action === actionKey;
                            const displayLabel =
                                isMuted && actionKey === "MUTE"
                                    ? "Update Mute Duration"
                                    : meta.label;

                            return (
                                <button
                                    key={actionKey}
                                    type="button"
                                    onClick={() => setAction(actionKey)}
                                    className={`w-full px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                                        isSelected
                                            ? meta.activeClass
                                            : "bg-panel-2/50 border-border-muted text-text-secondary hover:text-text-primary hover:bg-panel-2"
                                    }`}
                                >
                                    <div>
                                        <p className="font-semibold text-xs">
                                            {displayLabel}
                                        </p>
                                        <p className="text-[11px] opacity-80 mt-0.5">
                                            {meta.description}
                                        </p>
                                    </div>
                                    <span
                                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                            isSelected
                                                ? "border-current"
                                                : "border-border-muted"
                                        }`}
                                    >
                                        {isSelected && (
                                            <span className="w-2 h-2 rounded-full bg-current" />
                                        )}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Mute Duration */}
                {action === "MUTE" && (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="font-semibold text-text-primary">
                                Mute Duration
                            </label>
                            <span className="text-[11px] text-text-secondary tabular-nums">
                                {muteDurationMinutes} min
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {MUTE_PRESETS.map((preset) => (
                                <button
                                    key={preset.minutes}
                                    type="button"
                                    onClick={() =>
                                        setMuteDurationMinutes(preset.minutes)
                                    }
                                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                                        muteDurationMinutes === preset.minutes
                                            ? "bg-amber-500/15 text-amber-400 border-amber-500/45"
                                            : "bg-panel-2 border-border-muted text-text-secondary hover:text-text-primary"
                                    }`}
                                >
                                    {preset.label}
                                </button>
                            ))}
                            <div className="flex items-center gap-1.5 ml-auto">
                                <span className="text-[11px] text-text-secondary">
                                    Custom:
                                </span>
                                <input
                                    type="number"
                                    min={1}
                                    value={muteDurationMinutes}
                                    onChange={(e) =>
                                        setMuteDurationMinutes(Number(e.target.value))
                                    }
                                    aria-label="Custom mute duration in minutes"
                                    className="w-20 rounded-lg bg-panel-2 border border-border-muted px-2.5 py-1 text-xs text-text-primary focus:outline-none focus:border-primary-green tabular-nums"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Reason */}
                {(action === "MUTE" || action === "BAN") && (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="font-semibold text-text-primary">
                                Reason (shown to member)
                            </label>
                            <span className="text-[11px] text-text-secondary tabular-nums">
                                {reason.length}/300
                            </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {MODERATION_REASON_PRESETS.map((preset) => {
                                const isSelected = reason.trim() === preset.value;
                                return (
                                    <button
                                        key={preset.label}
                                        type="button"
                                        onClick={() => setReason(preset.value)}
                                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                                            isSelected
                                                ? action === "BAN"
                                                    ? "bg-rose-500/15 text-rose-400 border-rose-500/45"
                                                    : "bg-amber-500/15 text-amber-400 border-amber-500/45"
                                                : "bg-panel-2 border-border-muted text-text-secondary hover:text-text-primary"
                                        }`}
                                    >
                                        {preset.label}
                                    </button>
                                );
                            })}
                        </div>
                        <textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            rows={2}
                            maxLength={300}
                            placeholder="Select a quick reason above or type a custom reason..."
                            className="w-full rounded-xl bg-panel-2 border border-border-muted px-3 py-2 text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:border-primary-green resize-none"
                        />
                    </div>
                )}
            </div>

            <div className="px-5 py-3.5 border-t border-border-muted flex items-center justify-end gap-2 bg-panel-2/40">
                <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-panel-2 transition-colors cursor-pointer"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`px-4 py-2 rounded-lg text-xs transition-colors disabled:opacity-50 cursor-pointer ${activeMeta.submitClass}`}
                >
                    {isSubmitting ? "Applying..." : activeMeta.submitLabel}
                </button>
            </div>
        </form>
    );
};

export const ModerateUserModal: FC<ModerateUserModalProps> = ({
    isOpen,
    targetUser,
    isSubmitting,
    onClose,
    onSubmit,
}) => {
    return (
        <ModalShell
            isOpen={isOpen && Boolean(targetUser)}
            onClose={onClose}
            ariaLabel="Moderate Community User"
            panelClassName="max-w-md bg-panel border border-border-muted rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
            {isOpen && targetUser && (
                <ModerateUserFormBody
                    key={`${targetUser.id}-${Boolean(targetUser.moderation?.isBanned)}-${Boolean(targetUser.moderation?.isMuted)}`}
                    targetUser={targetUser}
                    isSubmitting={isSubmitting}
                    onClose={onClose}
                    onSubmit={onSubmit}
                />
            )}
        </ModalShell>
    );
};
