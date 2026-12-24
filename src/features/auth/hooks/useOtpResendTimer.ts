import { useCallback, useEffect, useState } from "react";

export function useOtpResendTimer(initialSeconds: number = 60) {
    const [timeLeft, setTimeLeft] = useState(initialSeconds);
    const [timerKey, setTimerKey] = useState(0);

    useEffect(() => {
        const timerId = setInterval(() => {
            setTimeLeft((prevTime) => {
                if (prevTime <= 1) {
                    clearInterval(timerId);
                    return 0;
                }
                return prevTime - 1;
            });
        }, 1000);

        return () => clearInterval(timerId);
    }, [timerKey]);

    const restartTimer = useCallback(() => {
        setTimeLeft(initialSeconds);
        setTimerKey((prev) => prev + 1);
    }, [initialSeconds]);

    return {
        timeLeft,
        restartTimer,
    };
}
