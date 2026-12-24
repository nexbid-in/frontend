import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setTheme } from "@/store/uiSlice";
import { profileService } from "../services/profileService";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { EditProfileModal } from "../components/EditProfileModal";
import { ChangePasswordModal } from "../components/ChangePasswordModal";
import { formatShortDate } from "@/utils";

interface InfoTooltipProps {
    text: string;
}

function InfoTooltip({ text }: InfoTooltipProps) {
    return (
        <span className="relative group/tooltip inline-flex items-center cursor-pointer">
            <svg
                className="w-3.5 h-3.5 text-dash-text-muted hover:text-dash-text transition-colors shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/tooltip:flex flex-col items-center pointer-events-none z-50">
                <span className="bg-dash-panel text-dash-text text-xs font-normal px-2.5 py-1 rounded border border-dash-border shadow-xl whitespace-nowrap">
                    {text}
                </span>
                <span className="w-1.5 h-1.5 bg-dash-panel border-r border-b border-dash-border rotate-45 -mt-0.5" />
            </span>
        </span>
    );
}

interface ProfileDetailFieldProps {
    label: string;
    isLoading: boolean;
    skeletonWidthClass?: string;
    tooltip?: string;
    children: React.ReactNode;
}

function ProfileDetailField({
    label,
    isLoading,
    skeletonWidthClass = "w-28",
    tooltip,
    children,
}: ProfileDetailFieldProps) {
    return (
        <div>
            <div className="flex items-center gap-1.5 mb-1">
                <p className="text-dash-text-muted">{label}</p>
                {tooltip && <InfoTooltip text={tooltip} />}
            </div>
            {isLoading ? (
                <div className={`h-5 ${skeletonWidthClass} bg-dash-panel-2 animate-pulse rounded`} />
            ) : (
                children
            )}
        </div>
    );
}

const THEME_OPTIONS = [
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
] as const;

export function PersonalDetailsPage() {
    const dispatch = useAppDispatch();
    const queryClient = useQueryClient();
    const authUser = useAppSelector((state) => state.auth.user);
    const theme = useAppSelector((state) => state.ui.theme);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);

    const { data: profile = null, isLoading } = useQuery({
        queryKey: QUERY_KEYS.profile.details(),
        queryFn: profileService.getProfile,
    });

    const displayName = profile?.firstName || authUser?.firstName || "";
    const lastName = profile?.lastName || (authUser?.lastName && authUser.lastName !== "undefined" ? authUser.lastName.trim() : "");
    const fullName = `${displayName}${lastName ? ` ${lastName}` : ""}`.trim() || "User";
    const userEmail = profile?.email || authUser?.email || "—";
    const userPhone = profile?.mobile ? profile.mobile : (isLoading ? "" : "Not provided");
    const hasMobile = Boolean(profile?.mobile && profile.mobile.trim() !== "");
    const hasPassword = Boolean(profile?.hasPassword);
    const clientId = profile?.id || authUser?.id || "—";
    const memberSince = formatShortDate(profile?.createdAt);

    const getPasswordDisplay = () => {
        if (profile?.hasPassword) {
            return "••••••••";
        }
        if (profile?.isGoogleLinked) {
            return "Managed via Google";
        }
        return "••••••••";
    };

    const handleThemeChange = (newTheme: "light" | "dark") => {
        if (!document.startViewTransition) {
            dispatch(setTheme(newTheme));
            return;
        }

        document.startViewTransition(() => {
            dispatch(setTheme(newTheme));
        });
    };

    return (
        <div>
            {isLoading ? (
                <div className="h-8 w-48 bg-dash-panel-2 animate-pulse rounded mb-8" />
            ) : (
                <div className="flex items-center justify-between mb-8">
                    <h1 className="text-2xl font-semibold text-dash-text">{fullName}</h1>
                    <button
                        type="button"
                        onClick={() => setIsEditModalOpen(true)}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-green hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                        <svg
                            className="w-3.5 h-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M18.375 2.625a2.121 2.121 0 1 1 3 3L7.125 19.875 3 21l1.125-4.125L18.375 2.625z" />
                            <path d="M15.75 5.25l3 3" />
                        </svg>
                        <span>Edit</span>
                    </button>
                </div>
            )}

            <section className="mb-10">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-y-6 gap-x-8 text-sm">
                    <ProfileDetailField label="Client ID" isLoading={isLoading}>
                        <p className="font-medium text-dash-text">{clientId}</p>
                    </ProfileDetailField>

                    <ProfileDetailField
                        label="Email"
                        isLoading={isLoading}
                        skeletonWidthClass="w-36"
                    >
                        <p className="font-medium text-dash-text">{userEmail}</p>
                    </ProfileDetailField>

                    <ProfileDetailField
                        label="Mobile number"
                        isLoading={isLoading}
                        tooltip={!isLoading && !hasMobile ? "Use edit to add number" : undefined}
                    >
                        <p className="font-medium text-dash-text">{userPhone}</p>
                    </ProfileDetailField>

                    <ProfileDetailField
                        label="Password"
                        isLoading={isLoading}
                        skeletonWidthClass="w-24"
                        tooltip={!isLoading && !hasPassword ? "Use forgot password to add password" : undefined}
                    >
                        <p className="font-medium text-dash-text">{getPasswordDisplay()}</p>
                    </ProfileDetailField>

                    <ProfileDetailField label="Member since" isLoading={isLoading}>
                        <p className="font-medium text-dash-text">{memberSince}</p>
                    </ProfileDetailField>

                    <ProfileDetailField
                        label="Google account"
                        isLoading={isLoading}
                        skeletonWidthClass="w-24"
                    >
                        <div className="flex items-center gap-1.5">
                            <span
                                className={`w-2 h-2 rounded-full ${
                                    profile?.isGoogleLinked ? "bg-primary-green" : "bg-gray-500"
                                }`}
                            />
                            <p className="font-medium text-dash-text">
                                {profile?.isGoogleLinked ? "Linked" : "Not linked"}
                            </p>
                        </div>
                    </ProfileDetailField>
                </div>
            </section>

            <section className="border-dash-border pt-8 mt-24">
                <h2 className="text-2xl font-semibold mb-4 text-dash-text">Settings</h2>
                <div className="border-t border-dash-border mb-6"></div>

                <div className="space-y-6">
                    <div className="flex items-center gap-8">
                        <label className="text-dash-text-muted text-sm pt-1 min-w-[80px]">Theme</label>
                        <div className="flex items-center space-x-6 text-sm">
                            {THEME_OPTIONS.map((option) => {
                                const isSelected = theme === option.value;
                                return (
                                    <label
                                        key={option.value}
                                        className="flex items-center space-x-2.5 cursor-pointer select-none group"
                                    >
                                        <input
                                            type="radio"
                                            name="theme"
                                            value={option.value}
                                            checked={isSelected}
                                            onChange={() => handleThemeChange(option.value)}
                                            className="sr-only"
                                        />
                                        <div
                                            className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                                                isSelected
                                                    ? "border-primary-green bg-dash-panel-2"
                                                    : "border-dash-border bg-dash-panel-2 group-hover:border-dash-text-muted"
                                            }`}
                                        >
                                            {isSelected && (
                                                <div className="w-2 h-2 rounded-full bg-primary-green" />
                                            )}
                                        </div>
                                        <span className="text-dash-text">{option.label}</span>
                                    </label>
                                );
                            })}
                        </div>
                    </div>

                    {hasPassword && !isLoading && (
                        <div className="flex items-center gap-8">
                            <label className="text-dash-text-muted text-sm min-w-[80px]">Password</label>
                            <button
                                type="button"
                                onClick={() => setIsChangePasswordModalOpen(true)}
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-green hover:text-emerald-400 transition-colors cursor-pointer"
                            >
                                <svg
                                    className="w-3.5 h-3.5"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                </svg>
                                <span>Change password</span>
                            </button>
                        </div>
                    )}
                </div>
            </section>

            <EditProfileModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                currentProfile={profile}
                onProfileUpdated={(updated) => {
                    queryClient.setQueryData(QUERY_KEYS.profile.details(), updated);
                }}
            />

            <ChangePasswordModal
                isOpen={isChangePasswordModalOpen}
                onClose={() => setIsChangePasswordModalOpen(false)}
            />
        </div>
    );
}
