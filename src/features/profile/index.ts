import { lazy } from "react";

export const ProfileLayout = lazy(() =>
    import("./components/ProfileLayout").then((m) => ({ default: m.ProfileLayout }))
);
export const PersonalDetailsPage = lazy(() =>
    import("./pages/PersonalDetailsPage").then((m) => ({ default: m.PersonalDetailsPage }))
);
export const JournalPage = lazy(() =>
    import("./pages/JournalPage").then((m) => ({ default: m.JournalPage }))
);
export const MyTicketsPage = lazy(() =>
    import("./pages/MyTicketsPage").then((m) => ({ default: m.MyTicketsPage }))
);
