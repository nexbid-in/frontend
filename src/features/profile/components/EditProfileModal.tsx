import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input, ModalCloseButton, ModalShell, Spinner } from "@/components/ui";
import { AvatarUploadField } from "./AvatarUploadField";
import { profileService, type UserProfileDTO, type UpdateProfileDTO } from "../services/profileService";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setCredentials } from "@/features/auth/store/authSlice";
import { showToast } from "@/store/uiSlice";
import { useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/queryKeys";

const editProfileSchema = z.object({
    firstName: z
        .string()
        .trim()
        .min(3, "First name must be at least 3 characters")
        .max(20, "First name cannot exceed 20 characters")
        .regex(/^[a-zA-Z\s]+$/, "Only letters are allowed"),
    lastName: z
        .string()
        .trim()
        .max(20, "Last name cannot exceed 20 characters")
        .regex(/^[a-zA-Z\s]*$/, "Only letters are allowed"),
    mobile: z
        .string()
        .trim()
        .refine(
            (val) => val === "" || /^[6-9]\d{9}$/.test(val),
            "Please enter a valid 10-digit mobile number"
        ),
});

type EditProfileFormData = z.infer<typeof editProfileSchema>;

interface EditProfileModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentProfile: UserProfileDTO | null;
    onProfileUpdated: (updated: UserProfileDTO) => void;
}

export function EditProfileModal({
    isOpen,
    onClose,
    currentProfile,
    onProfileUpdated,
}: EditProfileModalProps) {
    const titleId = useId();
    const dispatch = useAppDispatch();
    const queryClient = useQueryClient();
    const authUser = useAppSelector((state) => state.auth.user);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [apiError, setApiError] = useState<string | null>(null);

    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isImageRemoved, setIsImageRemoved] = useState(false);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<EditProfileFormData>({
        resolver: zodResolver(editProfileSchema),
        defaultValues: {
            firstName: "",
            lastName: "",
            mobile: "",
        },
    });

    useEffect(() => {
        if (isOpen && currentProfile) {
            reset({
                firstName: currentProfile.firstName || "",
                lastName: currentProfile.lastName || "",
                mobile: currentProfile.mobile || "",
            });
            setPreviewUrl(currentProfile.profileImage || authUser?.profileImage || null);
            setSelectedFile(null);
            setIsImageRemoved(false);
            setApiError(null);
        }
    }, [isOpen, currentProfile, authUser, reset]);

    useEffect(() => {
        return () => {
            if (previewUrl && previewUrl.startsWith("blob:")) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    const handleSelectAvatar = (file: File, objectUrl: string) => {
        setSelectedFile(file);
        setIsImageRemoved(false);
        setPreviewUrl(objectUrl);
    };

    const handleRemoveAvatar = () => {
        setSelectedFile(null);
        setPreviewUrl(null);
        setIsImageRemoved(true);
    };

    const onSubmit = async (data: EditProfileFormData) => {
        setIsSubmitting(true);
        setApiError(null);

        try {
            let finalProfileImageUrl: string | null | undefined = currentProfile?.profileImage;

            if (isImageRemoved) {
                finalProfileImageUrl = null;
            } else if (selectedFile) {
                finalProfileImageUrl = await profileService.uploadImageToCloudinary(selectedFile);
            }

            const payload: UpdateProfileDTO = {
                firstName: data.firstName.trim(),
                lastName: data.lastName.trim(),
                mobile: data.mobile.trim() ? data.mobile.trim() : null,
                profileImage: finalProfileImageUrl,
            };

            const updatedProfile = await profileService.updateProfile(payload);

            if (authUser) {
                dispatch(
                    setCredentials({
                        user: {
                            ...authUser,
                            firstName: updatedProfile.firstName,
                            lastName: updatedProfile.lastName,
                            profileImage: updatedProfile.profileImage,
                        },
                    })
                );
            }

            dispatch(
                showToast({
                    title: "Profile Updated",
                    message: "Your profile details have been saved successfully.",
                    type: "success",
                    duration: 5000,
                })
            );

            void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.profile.details() });
            onProfileUpdated(updatedProfile);
            onClose();
        } catch (error: unknown) {
            const message =
                error instanceof Error ? error.message : "Failed to update profile details.";
            setApiError(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            ariaLabelledBy={titleId}
            closeOnBackdropClick={!isSubmitting}
            closeOnEscape={!isSubmitting}
            zIndexClassName="z-[100]"
            backdropClassName="bg-black/70 backdrop-blur-sm animate-in fade-in duration-150"
            panelClassName="bg-dash-panel border border-dash-border rounded-xl p-6 max-w-md shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar animate-in fade-in zoom-in-95 duration-150"
        >
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-dash-border">
                    <div>
                        <h3 id={titleId} className="text-lg font-semibold text-dash-text">Edit Profile</h3>
                        <p className="text-xs text-dash-text-muted mt-0.5">
                            Update your personal information and photo
                        </p>
                    </div>
                    <ModalCloseButton
                        onClick={onClose}
                        disabled={isSubmitting}
                        ariaLabel="Close"
                        iconClassName="w-5 h-5"
                    />
                </div>

                {apiError && (
                    <div className="mb-4 p-3 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-md">
                        {apiError}
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <AvatarUploadField
                        previewUrl={previewUrl}
                        firstName={currentProfile?.firstName || authUser?.firstName}
                        lastName={currentProfile?.lastName || authUser?.lastName}
                        onSelectFile={handleSelectAvatar}
                        onRemovePhoto={handleRemoveAvatar}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="First Name"
                            id="edit-firstname"
                            variant="dash"
                            placeholder="First name"
                            {...register("firstName")}
                            error={errors.firstName?.message}
                        />

                        <Input
                            label="Last Name"
                            id="edit-lastname"
                            variant="dash"
                            placeholder="Last name"
                            {...register("lastName")}
                            error={errors.lastName?.message}
                        />
                    </div>

                    <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-dash-text-muted mb-1.5">
                            Email Address
                        </label>
                        <input
                            type="email"
                            disabled
                            value={currentProfile?.email || authUser?.email || ""}
                            className="w-full rounded-md px-3 py-2.5 text-sm bg-dash-panel-2 border border-dash-border text-dash-text-muted cursor-not-allowed outline-none select-none"
                        />
                        <p className="mt-1 text-[11px] text-dash-text-muted">
                            Email address is managed via your sign-in credentials and cannot be edited here.
                        </p>
                    </div>

                    <Input
                        label="Mobile Number"
                        id="edit-mobile"
                        variant="dash"
                        placeholder="10-digit mobile number"
                        {...register("mobile")}
                        error={errors.mobile?.message}
                    />

                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-dash-border mt-6">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="px-4 py-2 rounded-lg text-sm font-medium text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors border border-transparent hover:border-dash-border cursor-pointer disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium bg-primary-green hover:bg-primary-green-hover text-white transition-colors shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed min-w-[120px]"
                        >
                            {isSubmitting ? (
                                <span className="flex items-center gap-2">
                                    <Spinner size="md" className="text-white" />
                                    <span>Saving changes...</span>
                                </span>
                            ) : (
                                "Save Changes"
                            )}
                        </button>
                    </div>
                </form>
        </ModalShell>
    );
}
