import type { ReactNode } from "react";
import { Button, OtpInputGroup, Spinner } from "@/components/ui";

interface OtpVerificationShellProps {
    title: string;
    email: string;
    onChangeEmail?: () => void;
    successMessage: string | null;
    errorMessage: string | null;
    onOtpComplete: (code: string) => void;
    onSubmit: (e: React.FormEvent) => void;
    isSubmitting: boolean;
    submitLabel: string;
    submittingLabel: string;
    timeLeft: number;
    isResending: boolean;
    onResend: (e: React.MouseEvent) => void;
    children?: ReactNode;
}

export function OtpVerificationShell({
    title,
    email,
    onChangeEmail,
    successMessage,
    errorMessage,
    onOtpComplete,
    onSubmit,
    isSubmitting,
    submitLabel,
    submittingLabel,
    timeLeft,
    isResending,
    onResend,
    children,
}: OtpVerificationShellProps) {
    return (
        <>
            <h2 className="text-2xl font-bold mb-1.5 text-gray-900">{title}</h2>
            <div className="mb-6 mt-1">
                <p className="text-sm text-gray-500">We sent a 6-digit code to</p>
                <div className="flex items-center space-x-2 mt-1">
                    <span className="text-sm font-bold text-gray-900">{email}</span>
                    {onChangeEmail && (
                        <button
                            type="button"
                            onClick={onChangeEmail}
                            className="text-xs text-primary-green hover:text-primary-green-hover font-medium flex items-center transition cursor-pointer"
                        >
                            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                                />
                            </svg>
                            Change email
                        </button>
                    )}
                </div>
            </div>

            {successMessage && (
                <div className="bg-primary-green-light border border-green-200 rounded-md py-2.5 px-3 mb-4 flex items-center">
                    <span className="text-primary-green font-bold mr-2 flex-shrink-0">✓</span>
                    <p className="text-xs text-primary-green-hover font-medium whitespace-nowrap tracking-tight">
                        {successMessage}
                    </p>
                </div>
            )}
            {errorMessage && (
                <div className="mb-4 p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
                    {errorMessage}
                </div>
            )}

            <form onSubmit={onSubmit} className="space-y-6">
                <div>
                    <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-2">
                        Verification Code
                    </label>
                    <OtpInputGroup onComplete={onOtpComplete} />
                </div>

                {children}

                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? submittingLabel : submitLabel}
                </Button>
            </form>

            <div className="mt-5">
                {timeLeft > 0 ? (
                    <p className="text-sm text-gray-500">
                        Resend code in <span className="font-semibold text-primary-green">{timeLeft}s</span>
                    </p>
                ) : (
                    <button
                        type="button"
                        onClick={onResend}
                        disabled={isResending}
                        className="text-sm text-primary-green hover:text-primary-green-hover font-semibold transition cursor-pointer bg-transparent border-none p-0 flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isResending ? (
                            <>
                                <Spinner size="md" className="-ml-1 mr-2 text-primary-green" />
                                Resending...
                            </>
                        ) : (
                            "Resend Code"
                        )}
                    </button>
                )}
            </div>
        </>
    );
}
