import type {
    CommunityChannelType,
    CommunityReportReason,
    CommunityReportStatus,
} from "../types";

export const COMMUNITY_MAX_MESSAGE_LENGTH = 2000;
export const COMMUNITY_MAX_ATTACHMENTS = 3;
export const COMMUNITY_MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const COMMUNITY_VALID_IMAGE_TYPES: readonly string[] = [
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
];

export const COMMUNITY_REACTION_EMOJIS = ["👍", "🚀", "🔥", "❤️", "👀", "📉"] as const;

export const COMMUNITY_DEFAULT_DISCLAIMER =
    "Community posts reflect individual trader opinions and market commentary, not investment advice.";

export const COMMUNITY_CHANNEL_TYPES: ReadonlyArray<{
    value: CommunityChannelType;
    label: string;
    description: string;
}> = [
    {
        value: "PUBLIC",
        label: "Public",
        description: "Open chat for all community members",
    },
    {
        value: "ANNOUNCEMENT",
        label: "Announcement",
        description: "Read-only official updates (only admins can post)",
    },
];

export const COMMUNITY_REPORT_REASONS: ReadonlyArray<{
    value: CommunityReportReason;
    label: string;
    description: string;
}> = [
    {
        value: "SPAM",
        label: "Spam",
        description: "Repetitive, promotional, or off-topic flooding",
    },
    {
        value: "ABUSE",
        label: "Abuse / Harassment",
        description: "Personal attacks, hate speech, or abusive language",
    },
    {
        value: "SCAM_OR_PUMP",
        label: "Scam or Pump & Dump",
        description: "Coordinated manipulation, phishing, or fraudulent links",
    },
    {
        value: "FINANCIAL_ADVICE_SPAM",
        label: "Unsolicited Advisory Spam",
        description: "Guaranteed-return claims or paid advisory solicitation",
    },
    {
        value: "OTHER",
        label: "Other",
        description: "Any other community guideline violation",
    },
];

export const REPORT_REASON_LABEL_MAP: Record<CommunityReportReason, string> = {
    SPAM: "Spam",
    ABUSE: "Abuse",
    SCAM_OR_PUMP: "Scam / Pump",
    FINANCIAL_ADVICE_SPAM: "Advisory Spam",
    OTHER: "Other",
};

export const REPORT_STATUS_FILTERS: ReadonlyArray<{
    value: CommunityReportStatus | "ALL";
    label: string;
}> = [
    { value: "ALL", label: "All" },
    { value: "PENDING", label: "Pending" },
    { value: "REVIEWED", label: "Reviewed" },
    { value: "DISMISSED", label: "Dismissed" },
];
