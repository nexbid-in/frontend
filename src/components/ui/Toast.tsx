import { useEffect, useState, useCallback, useRef } from "react";

export interface ToastProps {
    title: string;
    message: string;
    type?: "success" | "info" | "warning" | "error";
    duration?: number;
    onClose: () => void;
}

const DEFAULT_DURATIONS: Record<"success" | "info" | "warning" | "error", number> = {
    success: 4000,
    info: 5000,
    warning: 5500,
    error: 6000,
};

export function Toast({
    title,
    message,
    type = "success",
    duration,
    onClose,
}: ToastProps) {
    const [isVisible, setIsVisible] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const closeTimerRef = useRef<number | null>(null);

    const effectiveDuration = duration !== undefined ? duration : DEFAULT_DURATIONS[type];

    useEffect(() => {
        const timer = window.setTimeout(() => setIsVisible(true), 20);
        return () => window.clearTimeout(timer);
    }, []);

    useEffect(() => {
        return () => {
            if (closeTimerRef.current !== null) {
                window.clearTimeout(closeTimerRef.current);
            }
        };
    }, []);

    const handleClose = useCallback(() => {
        setIsVisible(false);
        if (closeTimerRef.current !== null) {
            window.clearTimeout(closeTimerRef.current);
        }
        closeTimerRef.current = window.setTimeout(onClose, 250);
    }, [onClose]);

    useEffect(() => {
        if (effectiveDuration <= 0 || isPaused) return;

        const timer = setTimeout(() => {
            handleClose();
        }, effectiveDuration);

        return () => clearTimeout(timer);
    }, [effectiveDuration, isPaused, handleClose]);

    const isSuccess = type === "success";
    const isError = type === "error";
    const isWarning = type === "warning";

    return (
        <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className={`fixed bottom-6 left-6 z-[100] max-w-sm w-[calc(100vw-3rem)] sm:w-96 bg-dash-panel/95 backdrop-blur-md border border-dash-border rounded-xl shadow-2xl shadow-black/60 overflow-hidden transition-all duration-300 ease-out transform ${
                isVisible ? "translate-y-0 opacity-100 scale-100" : "translate-y-4 opacity-0 scale-95 pointer-events-none"
            }`}
            role="alert"
        >
            <div className="p-4 flex items-center gap-3.5">
                <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isSuccess
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : isError
                            ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                            : isWarning
                            ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                    }`}
                >
                    {isSuccess ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2.2"
                                d="M5 13l4 4L19 7"
                            />
                        </svg>
                    ) : isError ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 7.5h.01"
                            />
                        </svg>
                    ) : isWarning ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                            />
                        </svg>
                    ) : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                        </svg>
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-dash-text tracking-tight truncate">
                            {title}
                        </h4>
                        <span
                            className={`inline-block w-1.5 h-1.5 rounded-full animate-pulse shrink-0 ${
                                isSuccess
                                    ? "bg-emerald-400"
                                    : isError
                                    ? "bg-rose-400"
                                    : isWarning
                                    ? "bg-amber-400"
                                    : "bg-blue-400"
                            }`}
                        />
                    </div>
                    <p className="text-xs text-dash-text-muted mt-1 leading-relaxed break-words">
                        {message}
                    </p>
                </div>

                <button
                    onClick={handleClose}
                    className="text-dash-text-muted hover:text-white p-1 rounded-md hover:bg-dash-border/60 transition-colors shrink-0 cursor-pointer self-center"
                    aria-label="Close notification"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
        </div>
    );
}
