import { useCallback, useRef, useState, type FC } from "react";
import { Link } from "react-router-dom";
import { APP_ROUTES } from "@/constants/routes";
import { UserAvatar } from "@/components/ui";
import { useClickOutside, useEscapeKey } from "@/hooks";

interface UserMenuDropdownProps {
    user: {
        firstName?: string;
        lastName?: string;
        email?: string;
        profileImage?: string | null;
    } | null;
    onRequestSignOut: () => void;
}

export const UserMenuDropdown: FC<UserMenuDropdownProps> = ({
    user,
    onRequestSignOut,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const closeDropdown = useCallback(() => setIsOpen(false), []);
    useClickOutside(dropdownRef, isOpen, closeDropdown);
    useEscapeKey(isOpen, closeDropdown);

    const fullName = user
        ? `${user.firstName || ""}${
              user.lastName && user.lastName !== "undefined" ? ` ${user.lastName}` : ""
          }`.trim() || "User"
        : "User";

    return (
        <div className="relative flex items-center" ref={dropdownRef}>
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-expanded={isOpen}
                aria-haspopup="menu"
                className={`flex items-center justify-center rounded-full shrink-0 select-none cursor-pointer p-0 border-0 leading-none transition-all ${
                    isOpen
                        ? "ring-2 ring-primary-green"
                        : "hover:ring-2 hover:ring-dash-border focus:outline-none focus:ring-2 focus:ring-primary-green"
                }`}
            >
                <UserAvatar
                    src={user?.profileImage}
                    firstName={user?.firstName}
                    lastName={user?.lastName}
                    size="sm"
                    fallbackClassName="bg-violet-600 text-white"
                />
            </button>

            {isOpen && (
                <div
                    role="menu"
                    className="absolute right-0 top-full mt-2 w-64 bg-dash-panel border border-dash-border rounded-xl shadow-2xl py-1 z-50 animate-in fade-in zoom-in-95 duration-100"
                >
                    <div className="px-4 py-3 border-b border-dash-border flex items-center gap-3">
                        <UserAvatar
                            src={user?.profileImage}
                            firstName={user?.firstName}
                            lastName={user?.lastName}
                            size="md"
                            fallbackClassName="bg-violet-600 text-white"
                        />
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-dash-text truncate leading-tight">
                                {fullName}
                            </p>
                            <p
                                className="text-xs text-dash-text-muted truncate mt-0.5"
                                title={user?.email || ""}
                            >
                                {user?.email || ""}
                            </p>
                        </div>
                    </div>

                    <div className="py-1">
                        <Link
                            to={APP_ROUTES.USER.PROFILE}
                            onClick={closeDropdown}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors font-medium"
                        >
                            <svg
                                className="w-4 h-4 text-dash-text-muted"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <circle cx="12" cy="8" r="4" />
                                <path d="M4 20c0-4.418 3.582-8 8-8s8 3.582 8 8" />
                            </svg>
                            <span>My Account</span>
                        </Link>
                    </div>

                    <div className="pt-1 border-t border-dash-border">
                        <button
                            type="button"
                            onClick={() => {
                                closeDropdown();
                                onRequestSignOut();
                            }}
                            className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-dash-text-muted hover:text-dash-text hover:bg-dash-panel-2 transition-colors font-medium cursor-pointer text-left"
                        >
                            <svg
                                className="w-4 h-4 text-dash-text-muted"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                <polyline points="16 17 21 12 16 7" />
                                <line x1="21" y1="12" x2="9" y2="12" />
                            </svg>
                            <span>Sign out</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
