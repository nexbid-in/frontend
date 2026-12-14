import { useEffect } from "react";
import { AppRoutes } from "./routes/app-routes";
import { useAppDispatch } from "./store/hooks";
import { authService, setAuthFailed, setCredentials } from "@/features/auth";
import { NotificationProvider } from "@/features/notifications";

function App() {
    const dispatch = useAppDispatch();

    useEffect(() => {
        // Skip the /me bootstrap request when no session hint cookie is present
        const hasSession = document.cookie.includes("has_session=true");
        if (!hasSession) {
            dispatch(setAuthFailed());
            return;
        }

        const checkSession = async () => {
            try {
                const response = await authService.getMe();
                dispatch(setCredentials({ user: response.data.user }));
            } catch {
                dispatch(setAuthFailed());
            }
        };

        checkSession();
    }, [dispatch]);
    
    return (
        <NotificationProvider>
            <AppRoutes />
        </NotificationProvider>
    );
}

export default App;