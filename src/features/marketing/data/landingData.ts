export interface LandingStepItem {
    title: string;
    description: string;
    accent: "green" | "teal";
    iconPath: string;
}

export interface LandingFeatureItem {
    title: string;
    description: string;
    accent: "green" | "teal";
    iconPath: string;
    hasFeatureCardClass?: boolean;
}

export interface LandingReasonItem {
    title: string;
    description: string;
}

export interface LandingTestimonialItem {
    quote: string;
    name: string;
    role: string;
}

export const HOW_IT_WORKS_STEPS: LandingStepItem[] = [
    {
        title: "Create Account",
        description: "Get ₹10,000 virtual money instantly.",
        accent: "green",
        iconPath:
            "M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z",
    },
    {
        title: "Trade Real Stocks",
        description: "Experience real brokerage, taxes, and leverage.",
        accent: "teal",
        iconPath: "M2.25 18L9 11.25l3 3L21.75 4.5",
    },
    {
        title: "Level Up",
        description: "Analyze your trades, track performance, and learn safely.",
        accent: "green",
        iconPath: "M13 10V3L4 14h7v7l9-11h-7z",
    },
];

export const PLATFORM_FEATURES: LandingFeatureItem[] = [
    {
        title: "Real-Time Market Data",
        description: "Live prices and tickers.",
        accent: "green",
        iconPath: "M13 10V3L4 14h7v7l9-11h-7z",
    },
    {
        title: "Brokerage & Tax Simulation",
        description: "Simulated charges replicate real-world trading.",
        accent: "teal",
        iconPath:
            "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
    },
    {
        title: "Leverage Support",
        description: "Practice margin and leverage strategies.",
        accent: "green",
        iconPath:
            "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
    },
    {
        title: "Global P&L & Reports",
        description: "Detailed P&L statements and trade book.",
        accent: "teal",
        iconPath: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
    },
    {
        title: "Portfolio Tracking",
        description: "Track positions, holdings, and returns.",
        accent: "green",
        iconPath: "M20 7l-8-4-8 4m0 0l8 4m-8-4v10l8 4m0-10l8 4m-8-4v10",
        hasFeatureCardClass: true,
    },
    {
        title: "Fund Management",
        description: "Virtual wallet & top-up flow.",
        accent: "teal",
        iconPath:
            "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
        hasFeatureCardClass: true,
    },
    {
        title: "Trading Journal",
        description: "Capture trade rationale and review performance.",
        accent: "green",
        iconPath:
            "M12 6.253v13m0-13C6.5 6.253 2 10.998 2 17s4.5 10.747 10 10.747c5.5 0 10-4.998 10-10.747 0-6.002-4.5-10.747-10-10.747z",
        hasFeatureCardClass: true,
    },
    {
        title: "Community for Traders",
        description: "Share strategies and learn from peers.",
        accent: "teal",
        iconPath: "M12 4.354a4 4 0 110 5.292M15 10H9m6 0a9 9 0 11-18 0 9 9 0 0118 0z",
        hasFeatureCardClass: true,
    },
];

export const WHY_CHOOSE_REASONS: LandingReasonItem[] = [
    {
        title: "Practice Before You Risk",
        description: "Build confidence by testing strategies with zero financial consequences.",
    },
    {
        title: "Realistic Experience, Zero Loss",
        description: "Our simulation includes brokerage, taxes, and leverage for true-to-life practice.",
    },
    {
        title: "Learn Like a Pro",
        description: "Use detailed P&L reports and a trading journal to find your edge.",
    },
    {
        title: "Affordable Virtual Credits",
        description: "Keep practicing without breaking the bank with easy virtual top-ups.",
    },
    {
        title: "Modern, Fast, Secure",
        description: "A sleek, high-performance platform that protects your data.",
    },
];

export const EARLY_TESTIMONIALS: LandingTestimonialItem[] = [
    {
        quote:
            '"NexBid helped me understand trading without fear. The virtual money approach is perfect for beginners like me."',
        name: "Rohan",
        role: "Beginner Trader",
    },
    {
        quote:
            '"Feels just like real trading, but risk-free. I\'ve tested strategies I would never try with real money. Brilliant!"',
        name: "Ananya",
        role: "Student Investor",
    },
    {
        quote:
            '"NexBid gave me the exact tools I needed to build my trading confidence without losing my hard-earned savings."',
        name: "Rahul",
        role: "Aspiring Trader",
    },
];
