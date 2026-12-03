import { useState, useEffect, useRef, useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { showToast } from "@/store/uiSlice";
import { fundsService } from "../services/fundsService";
import { loadRazorpayScript } from "../utils/loadRazorpay";
import type { RazorpayOptions, RazorpayFailureResponse } from "@/types/razorpay";

export type PaymentStep =
    | "idle"
    | "creating_order"
    | "awaiting_payment"
    | "verifying"
    | "success"
    | "error";

interface UseRazorpayTopupOptions {
    isOpen: boolean;
    realAmount: number;
    onPaymentSuccess: (virtualAmountAdded: number, newBalance: number) => void;
}

export function useRazorpayTopup({
    isOpen,
    realAmount,
    onPaymentSuccess,
}: UseRazorpayTopupOptions) {
    const dispatch = useAppDispatch();
    const authUser = useAppSelector((state) => state.auth.user);
    const [step, setStep] = useState<PaymentStep>("idle");
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [errorCode, setErrorCode] = useState<string | null>(null);
    const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);

    const stepRef = useRef<PaymentStep>("idle");
    const currentOrderIdRef = useRef<string | null>(null);
    const hasFailedRef = useRef<boolean>(false);
    const hasSucceededRef = useRef<boolean>(false);
    const latestFailureAttemptRef = useRef<{ paymentId?: string | null; reason: string } | null>(null);
    const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const updateStep = useCallback((next: PaymentStep) => {
        stepRef.current = next;
        setStep(next);
    }, []);

    const clearSuccessTimer = useCallback(() => {
        if (successTimerRef.current !== null) {
            clearTimeout(successTimerRef.current);
            successTimerRef.current = null;
        }
    }, []);

    useEffect(() => {
        return () => {
            clearSuccessTimer();
        };
    }, [clearSuccessTimer]);

    useEffect(() => {
        if (isOpen) {
            clearSuccessTimer();
            updateStep("idle");
            setErrorMessage(null);
            setErrorCode(null);
            setCreatedOrderId(null);
            currentOrderIdRef.current = null;
            hasFailedRef.current = false;
            hasSucceededRef.current = false;
            latestFailureAttemptRef.current = null;
        } else {
            clearSuccessTimer();
        }
    }, [isOpen, clearSuccessTimer, updateStep]);

    const handleInitiatePayment = useCallback(async () => {
        try {
            clearSuccessTimer();
            updateStep("creating_order");
            setErrorMessage(null);
            setErrorCode(null);
            setCreatedOrderId(null);
            currentOrderIdRef.current = null;
            hasFailedRef.current = false;
            hasSucceededRef.current = false;
            latestFailureAttemptRef.current = null;

            const isLoaded = await loadRazorpayScript();
            if (!isLoaded || !window.Razorpay) {
                throw new Error("Unable to load Razorpay payment gateway. Please check your internet connection.");
            }

            const order = await fundsService.createTopupOrder(Math.round(realAmount));
            currentOrderIdRef.current = order.orderId;
            setCreatedOrderId(order.orderId);

            const options: RazorpayOptions = {
                key: order.keyId,
                amount: order.amount,
                currency: order.currency || "INR",
                name: "NexBid",
                description: `Virtual Margin Top-up (+${order.virtualAmount.toLocaleString("en-IN")} V-INR)`,
                order_id: order.orderId,
                prefill: {
                    name: authUser ? `${authUser.firstName} ${authUser.lastName}`.trim() : undefined,
                    email: authUser?.email,
                },
                theme: {
                    color: "#10b981",
                    backdrop_color: "rgba(0, 0, 0, 0.75)",
                },
                modal: {
                    ondismiss: async () => {
                        // Read stepRef instead of React state so Razorpay's closure sees live verification progress
                        if (
                            hasSucceededRef.current ||
                            stepRef.current === "verifying" ||
                            stepRef.current === "success"
                        ) {
                            return;
                        }

                        const activeOrderId = currentOrderIdRef.current;
                        const failedAttempt = latestFailureAttemptRef.current;

                        if (activeOrderId) {
                            const reason = failedAttempt?.reason || "Payment window closed by user";
                            const paymentId = failedAttempt?.paymentId || null;

                            try {
                                await fundsService.failTopupPayment({
                                    orderId: activeOrderId,
                                    paymentId,
                                    reason,
                                });
                            } catch (e) {
                                console.error("Failed to notify server of payment cancellation:", e);
                            }
                        }

                        if (failedAttempt) {
                            hasFailedRef.current = true;
                            setErrorMessage(failedAttempt.reason);
                            updateStep("error");
                            dispatch(
                                showToast({
                                    type: "error",
                                    title: "Payment Incomplete",
                                    message: failedAttempt.reason,
                                    duration: 5000,
                                })
                            );
                        } else {
                            dispatch(
                                showToast({
                                    type: "info",
                                    title: "Payment Cancelled",
                                    message: "Top-up was cancelled before completing payment.",
                                    duration: 4000,
                                })
                            );
                            updateStep("idle");
                        }
                    },
                },
                handler: async (response) => {
                    try {
                        hasSucceededRef.current = true;
                        updateStep("verifying");

                        const verification = await fundsService.verifyTopupPayment({
                            orderId: response.razorpay_order_id,
                            paymentId: response.razorpay_payment_id,
                            signature: response.razorpay_signature,
                        });

                        if (verification.success) {
                            updateStep("success");
                            clearSuccessTimer();
                            // Brief pause lets the user see the success state before closing the modal
                            successTimerRef.current = setTimeout(() => {
                                successTimerRef.current = null;
                                onPaymentSuccess(verification.virtualAmountAdded, verification.balance);
                            }, 700);
                        } else {
                            throw new Error("Payment verification failed on server");
                        }
                    } catch (err: unknown) {
                        hasSucceededRef.current = false;
                        hasFailedRef.current = true;
                        const message = err instanceof Error ? err.message : "Payment verification failed";
                        setErrorMessage(message);
                        updateStep("error");
                        dispatch(
                            showToast({
                                type: "error",
                                title: "Payment Verification Failed",
                                message,
                                duration: 6000,
                            })
                        );
                    }
                },
            };

            const rzp = new window.Razorpay(options);

            rzp.on("payment.failed", (failure: RazorpayFailureResponse) => {
                console.warn("Razorpay payment attempt declined/failed (retry available in modal):", failure);

                const desc =
                    failure?.error?.description ||
                    failure?.error?.reason ||
                    "Payment was declined by bank or cancelled.";
                const failedPaymentId = failure?.error?.metadata?.payment_id || null;

                latestFailureAttemptRef.current = {
                    paymentId: failedPaymentId,
                    reason: desc,
                };
            });

            updateStep("awaiting_payment");
            rzp.open();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to initiate payment";
            const code = (err as Error & { code?: string })?.code ?? null;
            setErrorMessage(message);
            setErrorCode(code);
            updateStep("error");
        }
    }, [authUser, clearSuccessTimer, dispatch, onPaymentSuccess, realAmount, updateStep]);

    const isBusy = step === "creating_order" || step === "verifying";

    return {
        step,
        errorMessage,
        errorCode,
        createdOrderId,
        isBusy,
        handleInitiatePayment,
    };
}
