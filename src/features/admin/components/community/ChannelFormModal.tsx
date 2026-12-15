import { useState, type FC, type FormEvent } from "react";
import { ModalCloseButton, ModalShell } from "@/components/ui";
import {
    COMMUNITY_CHANNEL_TYPES,
    type AdminCreateChannelRequestDTO,
    type AdminUpdateChannelRequestDTO,
    type CommunityChannelDTO,
    type CommunityChannelType,
} from "@/features/community";

interface ChannelFormModalProps {
    isOpen: boolean;
    channel: CommunityChannelDTO | null;
    isSubmitting: boolean;
    onClose: () => void;
    onCreate: (payload: AdminCreateChannelRequestDTO) => Promise<void>;
    onUpdate: (
        channelId: string,
        payload: AdminUpdateChannelRequestDTO
    ) => Promise<void>;
}

function slugify(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");
}

const ChannelFormBody: FC<Omit<ChannelFormModalProps, "isOpen">> = ({
    channel,
    isSubmitting,
    onClose,
    onCreate,
    onUpdate,
}) => {
    const isEdit = Boolean(channel);
    const [name, setName] = useState(channel?.name ?? "");
    const [slug, setSlug] = useState(channel?.slug ?? "");
    const [slugTouched, setSlugTouched] = useState(Boolean(channel));
    const [description, setDescription] = useState(channel?.description ?? "");
    const [type, setType] = useState<CommunityChannelType>(channel?.type ?? "PUBLIC");
    const [sortOrder, setSortOrder] = useState(channel?.sortOrder ?? 1);
    const [isArchived, setIsArchived] = useState(Boolean(channel?.isArchived));
    const [error, setError] = useState<string | null>(null);

    const handleNameChange = (val: string) => {
        setName(val);
        if (!isEdit && !slugTouched) {
            setSlug(slugify(val));
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        const cleanName = name.trim();
        const cleanSlug = slugify(slug);
        const cleanDescription = description.trim();

        if (cleanName.length < 2) {
            setError("Channel name must be at least 2 characters.");
            return;
        }
        if (!cleanSlug || cleanSlug.length < 2) {
            setError("Channel slug must be at least 2 characters.");
            return;
        }
        if (cleanDescription.length < 4) {
            setError("Description must be at least 4 characters.");
            return;
        }

        if (isEdit && channel) {
            await onUpdate(channel.id, {
                name: cleanName,
                description: cleanDescription,
                type,
                sortOrder: Number(sortOrder) || 0,
                isArchived,
            });
        } else {
            await onCreate({
                name: cleanName,
                slug: cleanSlug,
                description: cleanDescription,
                type,
                sortOrder: Number(sortOrder) || 0,
            });
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            <div className="px-5 py-4 border-b border-border-muted flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-semibold text-text-primary">
                        {isEdit ? "Edit Channel" : "Create Community Channel"}
                    </h3>
                    <p className="text-xs text-text-secondary mt-0.5">
                        Configure channel visibility, type, and ordering.
                    </p>
                </div>
                <ModalCloseButton
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-panel-2 transition-colors cursor-pointer"
                />
            </div>

            <div className="p-5 space-y-4 text-xs">
                {error && (
                    <div className="p-2.5 rounded-lg bg-red/10 border border-red/25 text-red">
                        {error}
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                        <label className="block font-medium text-text-primary">
                            Channel Name
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => handleNameChange(e.target.value)}
                            placeholder="e.g. Nifty Intraday"
                            className="w-full rounded-lg bg-panel-2 border border-border-muted px-3 py-2 text-text-primary focus:outline-none focus:border-primary-green"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="block font-medium text-text-primary">
                            Slug
                        </label>
                        <input
                            type="text"
                            value={slug}
                            disabled={isEdit}
                            onChange={(e) => {
                                setSlugTouched(true);
                                setSlug(e.target.value);
                            }}
                            placeholder="e.g. nifty-intraday"
                            className="w-full rounded-lg bg-panel-2 border border-border-muted px-3 py-2 font-mono text-text-primary focus:outline-none focus:border-primary-green disabled:opacity-60 disabled:cursor-not-allowed"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                        <label className="block font-medium text-text-primary">
                            Channel Type
                        </label>
                        <select
                            value={type}
                            onChange={(e) => setType(e.target.value)}
                            className="w-full rounded-lg bg-panel-2 border border-border-muted px-3 py-2 text-text-primary focus:outline-none focus:border-primary-green cursor-pointer"
                        >
                            {COMMUNITY_CHANNEL_TYPES.map((t) => (
                                <option key={t.value} value={t.value}>
                                    {t.label}
                                </option>
                            ))}
                        </select>
                        <p className="text-[11px] text-text-secondary">
                            {type === "ANNOUNCEMENT"
                                ? "Read-only for members (only admins can post)."
                                : "All active members can post messages."}
                        </p>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block font-medium text-text-primary">
                            Sort Order
                        </label>
                        <input
                            type="number"
                            min={0}
                            value={sortOrder}
                            onChange={(e) => setSortOrder(Number(e.target.value))}
                            className="w-full rounded-lg bg-panel-2 border border-border-muted px-3 py-2 text-text-primary focus:outline-none focus:border-primary-green"
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label className="block font-medium text-text-primary">
                        Description
                    </label>
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={2}
                        maxLength={280}
                        placeholder="Brief topic description for community members (min 4 chars)..."
                        className="w-full rounded-lg bg-panel-2 border border-border-muted px-3 py-2 text-text-primary focus:outline-none focus:border-primary-green resize-none"
                    />
                </div>

                {isEdit && (
                    <div className="flex flex-wrap gap-4 pt-1">
                        <label className="inline-flex items-center gap-2 cursor-pointer text-text-primary">
                            <input
                                type="checkbox"
                                checked={isArchived}
                                onChange={(e) => setIsArchived(e.target.checked)}
                                className="accent-rose-500 rounded"
                            />
                            <span>Archived (hidden from community members)</span>
                        </label>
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
                    {isSubmitting
                        ? "Saving..."
                        : isEdit
                        ? "Save Changes"
                        : "Create Channel"}
                </button>
            </div>
        </form>
    );
};

export const ChannelFormModal: FC<ChannelFormModalProps> = ({
    isOpen,
    channel,
    isSubmitting,
    onClose,
    onCreate,
    onUpdate,
}) => {
    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            ariaLabel={channel ? "Edit Community Channel" : "Create Community Channel"}
            panelClassName="max-w-lg bg-panel border border-border-muted rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
            {isOpen && (
                <ChannelFormBody
                    key={channel?.id ?? "new"}
                    channel={channel}
                    isSubmitting={isSubmitting}
                    onClose={onClose}
                    onCreate={onCreate}
                    onUpdate={onUpdate}
                />
            )}
        </ModalShell>
    );
};
