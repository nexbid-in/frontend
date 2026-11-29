import { useCallback, useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ModalCloseButton, ModalShell, PasswordInput, Spinner } from "@/components/ui";
import { PasswordRequirementsChecklist } from "./PasswordRequirementsChecklist";
import { profileService, type ChangePasswordDTO } from "../services/profileService";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";

const passwordSchema = z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(20, "Password must not exceed 20 characters")
    .refine((val) => !val.includes(" "), "Password must not contain spaces")
    .regex(/[A-Z]/, "Must contain at least one uppercase letter")
    .regex(/[a-z]/, "Must contain at least one lowercase letter")
    .regex(/[0-9]/, "Must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Must contain at least one special symbol");

const changePasswordFormSchema = z
    .object({
        currentPassword: z.string().min(1, "Current password is required"),
        newPassword: passwordSchema,
        confirmPassword: z.string().min(1, "Please confirm your new password"),
    })
    .refine((data) => data.currentPassword !== data.newPassword, {
        message: "New password cannot be the same as current password",
        path: ["newPassword"],
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        message: "Passwords do not match",
        path: ["confirmPassword"],
    });

type ChangePasswordFormData = z.infer<typeof changePasswordFormSchema>;

interface ChangePasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

export function ChangePasswordModal({ isOpen, onClose, onSuccess }: ChangePasswordModalProps) {
    const titleId = useId();
    const dispatch = useAppDispatch();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [apiError, setApiError] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        reset,
        clearErrors,
        watch,
        formState: { errors },
    } = useForm<ChangePasswordFormData>({
        resolver: zodResolver(changePasswordFormSchema),
        mode: "onChange",
        defaultValues: {
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
        },
    });

    const newPasswordValue = watch("newPassword") || "";

    const resetFormState = useCallback(() => {
        reset({
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
        });
        clearErrors();
        setApiError(null);
        setIsSubmitting(false);
    }, [reset, clearErrors]);

    const handleClose = () => {
        resetFormState();
        onClose();
    };

    useEffect(() => {
        if (!isOpen) {
            resetFormState();
        }
    }, [isOpen, resetFormState]);

    const onSubmit = async (data: ChangePasswordFormData) => {
        setIsSubmitting(true);
        setApiError(null);

        try {
            const payload: ChangePasswordDTO = {
                currentPassword: data.currentPassword,
                newPassword: data.newPassword,
            };

            const successMessage = await profileService.changePassword(payload);

            dispatch(
                showToast({
                    title: "Password Changed",
                    message: successMessage || "Your password has been changed successfully.",
                    type: "success",
                    duration: 5000,
                })
            );

            onSuccess?.();
            handleClose();
        } catch (error: unknown) {
            const message =
                error instanceof Error ? error.message : "Failed to change password. Please try again.";
            setApiError(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={handleClose}
            ariaLabelledBy={titleId}
            closeOnBackdropClick={!isSubmitting}
            closeOnEscape={!isSubmitting}
            zIndexClassName="z-[100]"
            backdropClassName="bg-black/70 backdrop-blur-sm animate-in fade-in duration-150"
            panelClassName="bg-dash-panel border border-dash-border rounded-xl p-6 max-w-md shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar animate-in fade-in zoom-in-95 duration-150"
        >
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-dash-border">
                    <div>
                        <h3 id={titleId} className="text-lg font-semibold text-dash-text">Change Password</h3>
                        <p className="text-xs text-dash-text-muted mt-0.5">
                            Update your password to keep your account secure
                        </p>
                    </div>
                    <ModalCloseButton
                        onClick={handleClose}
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
                    <PasswordInput
                        label="Current Password"
                        id="current-password"
                        variant="dash"
                        autoComplete="current-password"
                        placeholder="Enter your current password"
                        {...register("currentPassword")}
                        error={errors.currentPassword?.message}
                    />

                    <div>
                        <PasswordInput
                            label="New Password"
                            id="new-password"
                            variant="dash"
                            autoComplete="new-password"
                            placeholder="Enter your new password"
                            {...register("newPassword")}
                            error={errors.newPassword?.message}
                        />

                        <PasswordRequirementsChecklist password={newPasswordValue} />
                    </div>

                    <PasswordInput
                        label="Confirm New Password"
                        id="confirm-password"
                        variant="dash"
                        autoComplete="new-password"
                        placeholder="Confirm your new password"
                        {...register("confirmPassword")}
                        error={errors.confirmPassword?.message}
                    />

                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-dash-border mt-6">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isSubmitting}
                            className="px-4 py-2 rounded-lg text-sm font-medium text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors border border-transparent hover:border-dash-border cursor-pointer disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium bg-primary-green hover:bg-primary-green-hover text-white transition-colors shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed min-w-[140px]"
                        >
                            {isSubmitting ? (
                                <span className="flex items-center gap-2">
                                    <Spinner size="md" className="text-white" />
                                    <span>Changing...</span>
                                </span>
                            ) : (
                                "Change Password"
                            )}
                        </button>
                    </div>
                </form>
        </ModalShell>
    );
}
