import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "@/store/hooks";
import { authService, logout } from "@/features/auth";
import { queryClient } from "@/config/queryClient";
import { APP_ROUTES } from "@/constants/routes";
import { broadcastAuthEvent } from "@/utils";

interface UseSignOutOptions {
    redirectTo?: string;
    onAfterSignOut?: () => void;
}

/**
 * Coordinates backend logout, React Query cache clear, Redux session reset,
 * and redirect navigation with an in-flight guard against double submissions.
 */
export function useSignOut(options?: UseSignOutOptions) {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const [isSigningOut, setIsSigningOut] = useState(false);
    const inFlightRef = useRef(false);

    const redirectTo = options?.redirectTo ?? APP_ROUTES.USER.SIGN_IN;
    const onAfterSignOut = options?.onAfterSignOut;

    const signOut = useCallback(async () => {
        if (inFlightRef.current) return;
        inFlightRef.current = true;
        setIsSigningOut(true);

        try {
            await authService.logout();
            queryClient.clear();
            dispatch(logout());
            broadcastAuthEvent("LOGOUT");
            onAfterSignOut?.();
            navigate(redirectTo);
        } catch (error) {
            console.error("Failed to sign out", error);
        } finally {
            inFlightRef.current = false;
            setIsSigningOut(false);
        }
    }, [dispatch, navigate, onAfterSignOut, redirectTo]);

    return { signOut, isSigningOut };
}
