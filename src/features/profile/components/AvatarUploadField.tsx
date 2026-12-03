import { useRef, useState } from "react";
import { UserAvatar } from "@/components/ui";

const VALID_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

interface AvatarUploadFieldProps {
    previewUrl: string | null;
    firstName?: string;
    lastName?: string;
    onSelectFile: (file: File, previewObjectUrl: string) => void;
    onRemovePhoto: () => void;
}

export function AvatarUploadField({
    previewUrl,
    firstName,
    lastName,
    onSelectFile,
    onRemovePhoto,
}: AvatarUploadFieldProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [imageError, setImageError] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setImageError(null);

        const file = e.target.files?.[0];
        if (!file) return;

        if (!VALID_IMAGE_TYPES.includes(file.type)) {
            setImageError("Please upload a JPG, PNG, or WebP image.");
            return;
        }

        if (file.size > MAX_IMAGE_SIZE_BYTES) {
            setImageError("Image file size must be less than 5MB.");
            return;
        }

        // Revoke only locally generated blob URLs; remote CDN URLs cannot be revoked
        if (previewUrl && previewUrl.startsWith("blob:")) {
            URL.revokeObjectURL(previewUrl);
        }

        const objectUrl = URL.createObjectURL(file);
        onSelectFile(file, objectUrl);
    };

    const handleRemove = () => {
        // Revoke only locally generated blob URLs; remote CDN URLs cannot be revoked
        if (previewUrl && previewUrl.startsWith("blob:")) {
            URL.revokeObjectURL(previewUrl);
        }
        setImageError(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
        onRemovePhoto();
    };

    return (
        <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-dash-text-muted mb-2">
                Profile Picture
            </label>
            <div className="flex items-center gap-4 p-3 bg-dash-panel-2 rounded-xl border border-dash-border">
                <div className="relative group shrink-0">
                    <UserAvatar
                        src={previewUrl}
                        firstName={firstName}
                        lastName={lastName}
                        size="lg"
                        className="border-2 border-dash-border shadow-inner"
                        fallbackClassName="bg-emerald-600 text-white"
                    />
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-primary-green hover:bg-primary-green-hover text-white flex items-center justify-center shadow-md border-2 border-dash-panel transition-colors cursor-pointer"
                        title="Choose photo"
                    >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                    </button>
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="text-xs font-medium text-primary-green hover:text-emerald-400 transition-colors cursor-pointer"
                        >
                            Upload photo
                        </button>
                        {previewUrl && (
                            <>
                                <span className="text-gray-600">•</span>
                                <button
                                    type="button"
                                    onClick={handleRemove}
                                    className="text-xs font-medium text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                                >
                                    Remove
                                </button>
                            </>
                        )}
                    </div>
                    <p className="text-[11px] text-dash-text-muted leading-tight">
                        JPG, PNG or WebP. Max 5MB.
                    </p>
                </div>

                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    className="hidden"
                    onChange={handleFileChange}
                />
            </div>

            {imageError && (
                <p className="text-xs text-red-400 mt-1.5">{imageError}</p>
            )}
        </div>
    );
}
