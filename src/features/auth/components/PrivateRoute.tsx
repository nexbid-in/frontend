import { APP_ROUTES } from "@/constants/routes";
import { Navigate, Outlet } from "react-router-dom";
import { useAppSelector } from "@/store/hooks";

interface PrivateRouteProps {
    allowAdmin?: boolean;
}

export function PrivateRoute({ allowAdmin = false }: PrivateRouteProps) {
    const { isAuthenticated, isAuthLoading, isBlocked, user } = useAppSelector((state) => state.auth);

    if (isAuthLoading) {
        return <div className="h-screen w-screen flex items-center justify-center bg-dash-bg text-dash-text-muted text-sm">Loading...</div>;
    }

    if (isBlocked) {
        return <Navigate to={APP_ROUTES.USER.ACCOUNT_SUSPENDED} replace />;
    }
    
    if (!isAuthenticated) {
        return <Navigate to={APP_ROUTES.USER.SIGN_IN} replace />;
    }

    if (!allowAdmin && user?.role === 'ADMIN') {
        return <Navigate to={APP_ROUTES.ADMIN.DASHBOARD} replace />;
    }

    return <Outlet />;
}