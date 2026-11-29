import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
    children: ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
    message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    state: ErrorBoundaryState = {
        hasError: false,
        message: "",
    };

    static getDerivedStateFromError(error: Error): ErrorBoundaryState {
        return {
            hasError: true,
            message: error.message || "An unexpected error occurred.",
        };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error("Unhandled application error:", error, info);
    }

    private handleReload = () => {
        window.location.reload();
    };

    private handleGoHome = () => {
        window.location.assign("/");
    };

    render() {
        if (!this.state.hasError) {
            return this.props.children;
        }

        return (
            <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
                <div className="max-w-md w-full rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-2xl text-center space-y-4">
                    <div className="mx-auto w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.75">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 7.5h.01"
                            />
                        </svg>
                    </div>
                    <div>
                        <h1 className="text-lg font-semibold text-white">Something went wrong</h1>
                        <p className="text-xs text-slate-400 mt-1 break-words">{this.state.message}</p>
                    </div>
                    <div className="flex items-center justify-center gap-3 pt-2">
                        <button
                            type="button"
                            onClick={this.handleGoHome}
                            className="px-4 py-2 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                            Go Home
                        </button>
                        <button
                            type="button"
                            onClick={this.handleReload}
                            className="px-4 py-2 text-xs font-semibold rounded-md bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer"
                        >
                            Reload Page
                        </button>
                    </div>
                </div>
            </div>
        );
    }
}
