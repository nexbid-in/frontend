import { isRouteErrorResponse, useNavigate, useRouteError } from "react-router-dom";
import { APP_ROUTES } from "@/constants/routes";
import { useAppSelector } from "@/store/hooks";

export function NotFoundPage() {
    const navigate = useNavigate();
    const routeError = useRouteError();
    const { isAuthenticated, user } = useAppSelector((state) => state.auth);

    const isNon404Error =
        (isRouteErrorResponse(routeError) && routeError.status !== 404) ||
        routeError instanceof Error;

    const fallbackRoute =
        isAuthenticated && user?.role === "ADMIN"
            ? APP_ROUTES.ADMIN.DASHBOARD
            : isAuthenticated
              ? APP_ROUTES.USER.DASHBOARD
              : APP_ROUTES.USER.HOME;

    const handleGoBack = () => {
        if (window.history.length > 1) {
            navigate(-1);
        } else {
            navigate(fallbackRoute, { replace: true });
        }
    };

    return (
        <div className="relative h-screen w-full overflow-hidden bg-[#090A0D] text-zinc-100 flex items-center justify-center selection:bg-primary-green/30 selection:text-white">
            {/* Subtle architectural grid + masked emerald spotlight */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_55%_at_50%_50%,#000_55%,transparent_100%)]"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[26rem] w-[38rem] rounded-full bg-primary-green/[0.10] blur-[140px]"
            />

            {/* Focused centerpiece */}
            <main className="relative z-10 mx-auto w-full max-w-xl px-6 flex flex-col items-center text-center">
                <span className="select-none block text-[7rem] sm:text-[9.5rem] font-extrabold tracking-tighter leading-none bg-gradient-to-b from-white via-zinc-300 to-zinc-800 bg-clip-text text-transparent">
                    {isNon404Error ? "Oops" : "404"}
                </span>

                {/* Subtle market-line divider */}
                <div className="my-5 flex items-center gap-3 w-full max-w-[260px] justify-center">
                    <div className="h-px flex-1 bg-gradient-to-r from-transparent to-white/15" />
                    <svg
                        aria-hidden="true"
                        className="h-5 w-16 text-primary-green/85"
                        viewBox="0 0 64 20"
                        fill="none"
                    >
                        <path
                            d="M1 14L11 10L18 13L27 4L34 11H43"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                        <path
                            d="M47 11H63"
                            stroke="currentColor"
                            strokeOpacity="0.25"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeDasharray="2 3"
                        />
                        <circle cx="43" cy="11" r="2.2" fill="currentColor" />
                    </svg>
                    <div className="h-px flex-1 bg-gradient-to-l from-transparent to-white/15" />
                </div>

                <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white mb-3">
                    {isNon404Error ? "Something went wrong" : "Page not found"}
                </h1>

                <p className="text-sm sm:text-base text-zinc-400 max-w-md leading-relaxed mb-8">
                    {isNon404Error
                        ? "An unexpected error occurred while loading this view. Please try again."
                        : "The page you’re looking for doesn’t exist or has been moved."}
                </p>

                <button
                    type="button"
                    onClick={handleGoBack}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/12 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-zinc-300 hover:bg-white/[0.08] hover:text-white transition-all cursor-pointer"
                >
                    <svg
                        aria-hidden="true"
                        className="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        strokeWidth="2"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                    </svg>
                    <span>Go Back</span>
                </button>
            </main>
        </div>
    );
}
