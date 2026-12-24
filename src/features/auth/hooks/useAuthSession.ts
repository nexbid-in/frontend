import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { APP_ROUTES } from "@/constants/routes";
import { queryClient } from "@/config/queryClient";
import { useAppDispatch } from "@/store/hooks";
import { store } from "@/store/store";
import { setCredentials } from "../store/authSlice";
import { broadcastAuthEvent } from "@/utils";

type AuthenticatedUser = Parameters<typeof setCredentials>[0]["user"];

/**
 * Centralizes post-authentication session setup and suspended-account redirects.
 */
export function useAuthSession() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();

    const completeAuthSession = useCallback(
        (user: AuthenticatedUser, redirectTo: string = APP_ROUTES.USER.DASHBOARD) => {
            // Clear any cached queries from a prior session before storing new credentials
            queryClient.clear();
            dispatch(setCredentials({ user }));
            broadcastAuthEvent("LOGIN");
            navigate(redirectTo);
        },
        [dispatch, navigate]
    );

    const redirectIfSuspended = useCallback((): boolean => {
        if (store.getState().auth.isBlocked) {
            navigate(APP_ROUTES.USER.ACCOUNT_SUSPENDED);
            return true;
        }
        return false;
    }, [navigate]);

    return {
        completeAuthSession,
        redirectIfSuspended,
    };
}
