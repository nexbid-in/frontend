import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "@/store/hooks";
import { logout } from "@/features/auth/store/authSlice";
import { authService } from "@/features/auth/services/authService";
import { queryClient } from "@/config/queryClient";
import { APP_ROUTES } from "@/constants/routes";

interface UseSignOutOptions {
    redirectTo?: string;
    onAfterSignOut?: () => void;
}

/**
 * Coordinates backend logout, React Query cache clear, Redux session reset,
 * and post-logout navigation across layouts.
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
