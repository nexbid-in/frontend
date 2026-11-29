import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resetPasswordSchema, type ResetPasswordFormData } from "../schemas";
import { PasswordInput } from "@/components/ui";
import { authService } from "../services/authService";
import { useOtpResendTimer } from "../hooks/useOtpResendTimer";
import { OtpVerificationShell } from "./OtpVerificationShell";

interface ResetPasswordFormProps {
    email: string;
    onSuccess: () => void;
    onBack?: () => void;
}

export function ResetPasswordForm({ email, onSuccess, onBack }: ResetPasswordFormProps) {
    const { register, handleSubmit, formState: { errors } } = useForm<ResetPasswordFormData>({
        resolver: zodResolver(resetPasswordSchema),
        mode: "onChange",
    });

    const { timeLeft, restartTimer } = useOtpResendTimer(60);
    const [isLoading, setIsLoading] = useState(false);
    const [otp, setOtp] = useState("");
    const [isResending, setIsResending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    const onSubmit = async (data: ResetPasswordFormData) => {
        if (otp.length !== 6) {
            setError("Please enter the complete 6-digit code.");
            return;
        }

        setIsLoading(true);
        setError(null);
        setSuccessMsg(null);

        try {
            await authService.resetPassword({
                email,
                otp,
                password: data.password,
            });
            onSuccess();
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "An unexpected error occurred.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleResendCode = async (e: React.MouseEvent) => {
        e.preventDefault();
        setError(null);
        setSuccessMsg(null);
        setIsResending(true);

        try {
            await authService.forgotPassword(email);
            setSuccessMsg("A new verification code has been sent to your email!");
            restartTimer();
        } catch (err: unknown) {
            const errorMsg = err instanceof Error ? err.message : "";
            if (errorMsg.toLowerCase().includes("not found")) {
                setError("No account found with this email.");
            } else {
                setError(errorMsg || "An unexpected error occurred.");
            }
        } finally {
            setIsResending(false);
        }
    };

    return (
        <OtpVerificationShell
            title="Check your email"
            email={email}
            onChangeEmail={onBack}
            successMessage={successMsg}
            errorMessage={error}
            onOtpComplete={setOtp}
            onSubmit={handleSubmit(onSubmit)}
            isSubmitting={isLoading}
            submitLabel="Update Password"
            submittingLabel="Updating..."
            timeLeft={timeLeft}
            isResending={isResending}
            onResend={handleResendCode}
        >
            <PasswordInput
                label="New Password"
                placeholder="Min. 8 characters"
                {...register("password")}
                error={errors.password?.message}
            />
        </OtpVerificationShell>
    );
}
