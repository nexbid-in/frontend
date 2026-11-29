import { useState } from "react";
import { authService } from "../services/authService";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";
import { useAuthSession } from "../hooks/useAuthSession";
import { useOtpResendTimer } from "../hooks/useOtpResendTimer";
import { OtpVerificationShell } from "./OtpVerificationShell";

interface VerifyEmailFormProps {
    email: string;
    onChangeEmail: () => void;
}

export function VerifyEmailForm({ email, onChangeEmail }: VerifyEmailFormProps) {
    const dispatch = useAppDispatch();
    const { completeAuthSession } = useAuthSession();
    const { timeLeft, restartTimer } = useOtpResendTimer(60);

    const [otp, setOtp] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(
        "A verification code has been sent to your email."
    );

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (otp.length !== 6) {
            setError("Please enter the complete 6-digit code.");
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const response = await authService.verifyOtp(email, otp);

            const firstName = response.data?.user?.firstName;
            const welcomeGreeting = firstName ? `, ${firstName}` : "";

            dispatch(showToast({
                title: "Account Created Successfully",
                message: `Welcome to nexbid${welcomeGreeting}! Your trading account is ready.`,
                type: "success",
            }));

            completeAuthSession(response.data.user);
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
            await authService.resendOtp(email);
            setSuccessMsg("A new verification code has been sent to your email!");
            restartTimer();
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "An unexpected error occurred.");
        } finally {
            setIsResending(false);
        }
    };

    return (
        <OtpVerificationShell
            title="Verify your email"
            email={email}
            onChangeEmail={onChangeEmail}
            successMessage={successMsg}
            errorMessage={error}
            onOtpComplete={setOtp}
            onSubmit={handleSubmit}
            isSubmitting={isLoading}
            submitLabel="Confirm & Continue"
            submittingLabel="Verifying..."
            timeLeft={timeLeft}
            isResending={isResending}
            onResend={handleResendCode}
        />
    );
}