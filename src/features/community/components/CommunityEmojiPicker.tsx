import { lazy, Suspense, type FC } from "react";
import type { EmojiClickData, Theme } from "emoji-picker-react";
import { Spinner } from "@/components/ui";

const LazyEmojiPicker = lazy(() => import("emoji-picker-react"));

interface CommunityEmojiPickerProps {
    onSelect: (emoji: string) => void;
    width?: number;
    height?: number;
}

export const CommunityEmojiPicker: FC<CommunityEmojiPickerProps> = ({
    onSelect,
    width = 320,
    height = 380,
}) => {
    const handleEmojiClick = (emojiData: EmojiClickData) => {
        onSelect(emojiData.emoji);
    };

    return (
        <div
            className="wa-emoji-picker rounded-2xl border border-dash-border bg-[#161717] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
            style={{ width }}
        >
            <Suspense
                fallback={
                    <div
                        className="flex items-center justify-center bg-[#161717] text-dash-text-muted"
                        style={{ width, height }}
                    >
                        <Spinner size="md" className="text-primary-green" />
                    </div>
                }
            >
                <LazyEmojiPicker
                    theme={"dark" as Theme}
                    onEmojiClick={handleEmojiClick}
                    width={width}
                    height={height}
                    lazyLoadEmojis
                    searchPlaceholder="Search emoji"
                    previewConfig={{ showPreview: false }}
                    skinTonesDisabled={false}
                />
            </Suspense>
        </div>
    );
};
