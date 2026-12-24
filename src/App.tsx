import { useEffect } from "react";
import { AppRoutes } from "./routes/app-routes";
import { useAppDispatch } from "./store/hooks";
import {
    authService,
    logout,
    setAccountBlocked,
    setAuthFailed,
    setCredentials,
} from "@/features/auth";
import { NotificationProvider } from "@/features/notifications";
import { setTheme } from "@/store/uiSlice";
import { subscribeAuthSync } from "@/utils";

function App() {
    const dispatch = useAppDispatch();

    useEffect(() => {
        // Skip the /me bootstrap request when no session hint cookie is present
        const hasSession = document.cookie.includes("has_session=true");
        if (!hasSession) {
            dispatch(setAuthFailed());
        } else {
            const checkSession = async () => {
                try {
                    const response = await authService.getMe();
                    dispatch(setCredentials({ user: response.data.user }));
                } catch {
                    dispatch(setAuthFailed());
                }
            };

            void checkSession();
        }

        const unsubscribeAuthSync = subscribeAuthSync((event) => {
            if (event.type === "LOGOUT") {
                dispatch(logout());
            } else if (event.type === "ACCOUNT_BLOCKED") {
                dispatch(setAccountBlocked());
            } else if (event.type === "LOGIN") {
                void authService
                    .getMe()
                    .then((response) => {
                        dispatch(setCredentials({ user: response.data.user }));
                    })
                    .catch(() => {
                        dispatch(setAuthFailed());
                    });
            }
        });

        const handleThemeStorage = (event: StorageEvent) => {
            if (event.key === "nexbid_theme" && (event.newValue === "light" || event.newValue === "dark")) {
                dispatch(setTheme(event.newValue));
            }
        };
        window.addEventListener("storage", handleThemeStorage);

        return () => {
            unsubscribeAuthSync();
            window.removeEventListener("storage", handleThemeStorage);
        };
    }, [dispatch]);
    
    return (
        <NotificationProvider>
            <AppRoutes />
        </NotificationProvider>
    );
}

export default App;