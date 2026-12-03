import type { FC } from "react";
import { StatusBadge, UserAvatar } from "@/components/ui";
import { formatINR } from "@/utils";
import type { AdminWalletListItemDTO } from "../types";

export interface AdminFundsWalletRowProps {
    wallet: AdminWalletListItemDTO;
    onRequestStatusToggle: (wallet: AdminWalletListItemDTO, nextStatus: "ACTIVE" | "FROZEN") => void;
}

/**
 * Renders a single user wallet row with margin balances and Freeze/Unfreeze action.
 */
export const AdminFundsWalletRow: FC<AdminFundsWalletRowProps> = ({
    wallet,
    onRequestStatusToggle,
}) => {
    const fullName = `${wallet.user.firstName} ${wallet.user.lastName}`.trim();
    const isFrozen = wallet.status === "FROZEN";
    const isSuspended = wallet.status === "SUSPENDED";
    const nextStatus: "ACTIVE" | "FROZEN" = isFrozen ? "ACTIVE" : "FROZEN";

    return (
        <tr className="hover:bg-panel-2/40 transition-colors group">
            <td className="py-3 px-4 whitespace-nowrap">
                <div className="flex items-center gap-2.5">
                    <UserAvatar
                        firstName={wallet.user.firstName}
                        lastName={wallet.user.lastName}
                        src={wallet.user.profileImage}
                        size="sm"
                    />
                    <div className="min-w-0">
                        <div className="text-xs font-semibold text-text-primary truncate max-w-[170px]">
                            {fullName || "User"}
                        </div>
                        <div className="text-[11px] text-text-secondary truncate max-w-[190px]">
                            {wallet.user.email}
                        </div>
                    </div>
                </div>
            </td>

            <td className="py-3 px-4 text-right font-mono whitespace-nowrap">
                <span className="font-semibold text-text-primary">
                    ₹{formatINR(wallet.availableMargin)}
                </span>
            </td>

            <td className="py-3 px-4 text-right font-mono whitespace-nowrap">
                <span className="text-text-secondary">
                    ₹{formatINR(wallet.usedMargin)}
                </span>
            </td>

            <td className="py-3 px-4 text-right font-mono whitespace-nowrap">
                <span className="text-text-primary font-medium">
                    ₹{formatINR(wallet.totalRealSpent)}
                </span>
            </td>

            <td className="py-3 px-4 text-right font-mono whitespace-nowrap">
                <span className="text-emerald-400 font-medium">
                    ₹{formatINR(wallet.totalVirtualBought)}
                </span>
            </td>

            <td className="py-3 px-4 whitespace-nowrap">
                <StatusBadge status={wallet.status} variant="admin" />
            </td>

            <td className="py-3 px-4 text-right whitespace-nowrap">
                <button
                    type="button"
                    disabled={isSuspended}
                    onClick={() => onRequestStatusToggle(wallet, nextStatus)}
                    title={
                        isSuspended
                            ? "User account is blocked. Unblock the user in User Accounts first."
                            : isFrozen
                            ? `Unfreeze ${fullName || "user"}'s wallet`
                            : `Freeze ${fullName || "user"}'s wallet`
                    }
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded border transition-all ${
                        isSuspended
                            ? "opacity-60 cursor-not-allowed text-text-secondary border-border-muted bg-panel-2"
                            : isFrozen
                            ? "text-emerald-400 hover:text-white hover:bg-emerald-600 border-emerald-500/30 cursor-pointer"
                            : "text-amber-400 hover:text-black hover:bg-amber-400 border-amber-400/30 cursor-pointer"
                    }`}
                >
                    {isSuspended ? "User Blocked" : isFrozen ? "Unfreeze" : "Freeze"}
                </button>
            </td>
        </tr>
    );
};
