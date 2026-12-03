export const APP_ROUTES = {
    USER: {
        HOME: '/',
        SIGN_IN: '/signin',
        SIGN_UP: '/signup',
        FORGOT_PASSWORD: '/forgot-password',
        ACCOUNT_SUSPENDED: '/account-suspended',

        ABOUT: '/about',
        PRODUCTS: '/products',
        PRICING: '/pricing',
        SUPPORT: '/support',

        DASHBOARD: '/app',
        PROFILE: '/app/profile',
        PROFILE_PNL: '/app/profile/pnl',
        PROFILE_TRADE_BOOK: '/app/profile/trade-book',
        PROFILE_JOURNAL: '/app/profile/journal',
        PROFILE_TICKETS: '/app/profile/tickets',
        WATCHLIST: '/app/watchlist',
        PORTFOLIO: '/app/portfolio',
        ORDERS: '/app/orders',
        FUNDS: '/app/funds',
    },
    ADMIN: {
        SIGN_IN: '/admin/login',
        DASHBOARD: '/admin/dashboard',
        USERS: '/admin/users',
        FUNDS: '/admin/funds',
        STOCKS: '/admin/stocks',
        ORDERS: '/admin/orders',
        SUPPORT: '/admin/support',
    }
} as const;

export const API_ROUTES = {
    AUTH: {
        LOGIN: '/auth/login',
        REGISTER: '/auth/register',
        VERIFY_OTP: '/auth/verify-email',
        RESEND_OTP: '/auth/resend-otp',
        LOGOUT: '/auth/logout',
        ME: '/auth/me',
        FORGOT_PASSWORD: '/auth/forgot-password',
        RESET_PASSWORD: '/auth/reset-password',
        REFRESH: '/auth/refresh',
        GOOGLE: '/auth/google',
    },
    USER: {
        PROFILE: '/users/profile',
        UPLOAD_SIGNATURE: '/users/profile/upload-signature',
        CHANGE_PASSWORD: '/users/profile/change-password',
    },
    WALLET: {
        OVERVIEW: '/wallet/overview',
        STATEMENT: '/wallet/statement',
        CREATE_ORDER: '/wallet/create-order',
        VERIFY_PAYMENT: '/wallet/verify-payment',
        FAIL_PAYMENT: '/wallet/fail-payment',
        TOPUP_HISTORY: '/wallet/topup-history',
    },
    ADMIN: {
        USERS: '/admin/users',
        USER_STATUS: (userId: string) => `/admin/users/${userId}/status`,
        ORDERS: '/admin/orders',
        ORDER_METRICS: '/admin/orders/metrics',
        ORDER_DETAILS: (orderId: string) => `/admin/orders/${orderId}`,
        CANCEL_ORDER: (orderId: string) => `/admin/orders/${orderId}/cancel`,
        STOCKS: '/admin/stocks',
        STOCK_STATUS: (stockId: string) => `/admin/stocks/${stockId}/status`,
        STOCK_DETAILS: (stockId: string) => `/admin/stocks/${stockId}`,
        FUNDS_METRICS: '/admin/funds/metrics',
        FUNDS_PAYMENTS: '/admin/funds/payments',
        FUNDS_RECONCILE_PAYMENT: (paymentOrderId: string) => `/admin/funds/payments/${paymentOrderId}/reconcile`,
        FUNDS_WALLETS: '/admin/funds/wallets',
        FUNDS_WALLET_STATUS: (userId: string) => `/admin/funds/wallets/${userId}/status`,
    },
    STOCKS: {
        SEARCH: '/stocks/search',
    },
    WATCHLIST: {
        ROOT: '/watchlist',
        ITEM: (stockId: string) => `/watchlist/${stockId}`,
    },
    MARKET: {
        HISTORY: '/market/history',
        OVERVIEW: (symbol: string) => `/market/overview/${encodeURIComponent(symbol)}`,
    },
    ORDERS: {
        ROOT: '/orders',
        MARKET_STATUS: '/orders/market-status',
        CANCEL: (id: string) => `/orders/${id}`,
    },
    PORTFOLIO: {
        POSITIONS: '/portfolio/positions',
        HOLDINGS: '/portfolio/holdings',
        PNL: '/portfolio/pnl',
        TRADEBOOK: '/portfolio/tradebook',
        SQUARE_OFF: (id: string) => `/portfolio/positions/${id}/square-off`,
    },
    DASHBOARD: {
        OVERVIEW: '/dashboard/overview',
    },
} as const;
