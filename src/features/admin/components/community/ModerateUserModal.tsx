import { useState, type FC, type FormEvent } from "react";
import { ModalCloseButton, ModalShell } from "@/components/ui";
import type {
    AdminUserModerationRequestDTO,
    CommunityModerationAction,
} from "@/features/community";

interface ModerateUserModalProps {
    isOpen: boolean;
    targetUser: { id: string; name: string } | null;
    isSubmitting: boolean;
    onClose: () => void;
    onSubmit: (
        userId: string,
        payload: AdminUserModerationRequestDTO
    ) => Promise<void>;
}

const ACTIONS: ReadonlyArray<{
    value: CommunityModerationAction;
    label: string;
    tone: string;
}> = [
    {
        value: "MUTE",
        label: "Mute User",
        tone: "bg-amber-500/15 text-amber-400 border-amber-500/40",
    },
    {
        value: "UNMUTE",
        label: "Unmute User",
        tone: "bg-primary-green/15 text-primary-green border-primary-green/40",
    },
    {
        value: "BAN",
        label: "Ban from Community",
        tone: "bg-red/15 text-red border-red/40",
    },
    {
        value: "UNBAN",
        label: "Unban User",
        tone: "bg-primary-green/15 text-primary-green border-primary-green/40",
    },
];

const ModerateUserFormBody: FC<{
    targetUser: { id: string; name: string };
    isSubmitting: boolean;
    onClose: () => void;
    onSubmit: (
        userId: string,
        payload: AdminUserModerationRequestDTO
    ) => Promise<void>;
}> = ({ targetUser, isSubmitting, onClose, onSubmit }) => {
    const [action, setAction] = useState<CommunityModerationAction>("MUTE");
    const [muteDurationMinutes, setMuteDurationMinutes] = useState(60);
    const [reason, setReason] = useState("");

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        await onSubmit(targetUser.id, {
            action,
            muteDurationMinutes:
                action === "MUTE"
                    ? Math.max(1, Number(muteDurationMinutes) || 60)
                    : undefined,
            reason: reason.trim() || undefined,
        });
    };

    return (
        <form onSubmit={handleSubmit}>
            <div className="px-5 py-4 border-b border-border-muted flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-semibold text-text-primary">
                        Moderate Community Member
                    </h3>
                    <p className="text-xs text-text-secondary mt-0.5">
                        {targetUser.name}
                    </p>
                </div>
                <ModalCloseButton
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-panel-2 transition-colors cursor-pointer"
                />
            </div>

            <div className="p-5 space-y-4 text-xs">
                <div className="space-y-1.5">
                    <label className="block font-medium text-text-primary">Action</label>
                    <div className="grid grid-cols-2 gap-2">
                        {ACTIONS.map((item) => (
                            <button
                                key={item.value}
                                type="button"
                                onClick={() => setAction(item.value)}
                                className={`px-3 py-2 rounded-lg border font-semibold transition-colors cursor-pointer ${
                                    action === item.value
                                        ? item.tone
                                        : "bg-panel-2 border-border-muted text-text-secondary hover:text-text-primary"
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                </div>

                {action === "MUTE" && (
                    <div className="space-y-1.5">
                        <label className="block font-medium text-text-primary">
                            Mute Duration (minutes)
                        </label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                            {[15, 60, 360, 1440, 10080].map((mins) => (
                                <button
                                    key={mins}
                                    type="button"
                                    onClick={() => setMuteDurationMinutes(mins)}
                                    className={`px-2 py-1 rounded border text-[11px] cursor-pointer ${
                                        muteDurationMinutes === mins
                                            ? "bg-amber-500/15 text-amber-400 border-amber-500/40"
                                            : "bg-panel-2 border-border-muted text-text-secondary"
                                    }`}
                                >
                                    {mins < 60
                                        ? `${mins}m`
                                        : mins < 1440
                                        ? `${mins / 60}h`
                                        : `${mins / 1440}d`}
                                </button>
                            ))}
                        </div>
                        <input
                            type="number"
                            min={1}
                            value={muteDurationMinutes}
                            onChange={(e) =>
                                setMuteDurationMinutes(Number(e.target.value))
                            }
                            className="w-full rounded-lg bg-panel-2 border border-border-muted px-3 py-2 text-text-primary focus:outline-none focus:border-primary-green"
                        />
                    </div>
                )}

                {(action === "MUTE" || action === "BAN") && (
                    <div className="space-y-1.5">
                        <label className="block font-medium text-text-primary">
                            Reason (shown to user)
                        </label>
                        <textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            rows={2}
                            maxLength={300}
                            placeholder="e.g. Repeated spam or pump-and-dump promotion"
                            className="w-full rounded-lg bg-panel-2 border border-border-muted px-3 py-2 text-text-primary focus:outline-none focus:border-primary-green resize-none"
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
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-primary-green hover:bg-primary-green-hover text-white transition-colors disabled:opacity-50 cursor-pointer"
                >
                    {isSubmitting ? "Applying..." : "Apply Action"}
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
            panelClassName="max-w-md bg-panel border border-border-muted rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
            {isOpen && targetUser && (
                <ModerateUserFormBody
                    key={targetUser.id}
                    targetUser={targetUser}
                    isSubmitting={isSubmitting}
                    onClose={onClose}
                    onSubmit={onSubmit}
                />
            )}
        </ModalShell>
    );
};
