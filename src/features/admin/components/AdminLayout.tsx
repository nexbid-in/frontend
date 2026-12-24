import { useState, useRef, type ReactNode } from "react";
import { Outlet } from "react-router-dom";
import { Toast } from "@/components/ui";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { hideToast } from "@/store/uiSlice";
import { useScrollToTopOnRouteChange } from "@/hooks/useScrollToTopOnRouteChange";
import { AdminSidebar } from "./AdminSidebar";
import { AdminNavbar } from "./AdminNavbar";

interface AdminLayoutProps {
    children?: ReactNode;
    title?: string;
}

export function AdminLayout({ children, title }: AdminLayoutProps) {
    const dispatch = useAppDispatch();
    const toast = useAppSelector((state) => state.ui.toast);
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const contentScrollRef = useRef<HTMLDivElement>(null);

    useScrollToTopOnRouteChange(contentScrollRef);

    return (
        <div className="admin-theme bg-bg text-text-primary font-sans antialiased selection:bg-primary-green/20 selection:text-primary-green flex h-screen overflow-hidden">   
            <AdminSidebar
                isMobileOpen={isMobileOpen}
                onCloseMobile={() => setIsMobileOpen(false)}
            />
            <div ref={contentScrollRef} className="flex-1 flex flex-col overflow-y-auto custom-scrollbar">             
                <AdminNavbar
                    title={title}
                    onToggleMobileSidebar={() => setIsMobileOpen((prev) => !prev)}
                />
                {children || <Outlet />}
            </div>

            {toast && (
                <Toast
                    title={toast.title}
                    message={toast.message}
                    type={toast.type}
                    duration={toast.duration}
                    onClose={() => dispatch(hideToast())}
                />
            )}
        </div>
    );
}
