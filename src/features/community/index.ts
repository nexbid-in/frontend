import { lazy } from "react";

export const CommunityPage = lazy(() =>
    import("./pages/CommunityPage").then((m) => ({ default: m.CommunityPage }))
);

export { communityService } from "./services/communityService";
export { adminCommunityService } from "./services/adminCommunityService";
export {
    COMMUNITY_CHANNEL_TYPES,
    REPORT_REASON_LABEL_MAP,
    REPORT_STATUS_FILTERS,
} from "./constants/communityMeta";
export type * from "./types";
