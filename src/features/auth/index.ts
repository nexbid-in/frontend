import { lazy } from "react";

export const SignUpPage = lazy(() => import("./pages/SignUpPage"));
export const SignInPage = lazy(() => import("./pages/SignInPage"));
export const AdminSignInPage = lazy(() => import("./pages/AdminSignInPage"));
export const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage"));
export const AccountSuspendedPage = lazy(() => import("./pages/AccountSuspendedPage"));

export * from "./components/PrivateRoute";
export * from "./components/PublicRoute";
export * from "./components/AdminRoute";

export { authService } from "./services/authService";
export {
    default as authReducer,
    setCredentials,
    logout,
    setAuthFailed,
    setAccountBlocked,
    type AuthUser,
} from "./store/authSlice";
