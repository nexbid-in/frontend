import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { authReducer, logout, setAuthFailed, setAccountBlocked } from '@/features/auth';
import uiReducer from '@/store/uiSlice';
import { queryClient } from '@/config/queryClient';
import { registerApiAuthHandlers } from '@/config/apiClient';
import { marketWebSocketService } from '@/features/watchlist';
import { broadcastAuthEvent } from '@/utils/authBroadcast';

// Clear cached server state and close market streams whenever the auth session ends
const listenerMiddleware = createListenerMiddleware();

listenerMiddleware.startListening({
    actionCreator: logout,
    effect: () => {
        queryClient.clear();
        marketWebSocketService.reset();
    },
});

listenerMiddleware.startListening({
    actionCreator: setAuthFailed,
    effect: () => {
        queryClient.clear();
        marketWebSocketService.reset();
    },
});

listenerMiddleware.startListening({
    actionCreator: setAccountBlocked,
    effect: () => {
        queryClient.clear();
        marketWebSocketService.reset();
    },
});

export const store = configureStore({
    reducer: {
        auth: authReducer,
        ui: uiReducer,
    },
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().prepend(listenerMiddleware.middleware),
});

registerApiAuthHandlers({
    onLogout: () => {
        store.dispatch(logout());
        broadcastAuthEvent('LOGOUT');
    },
    onAccountBlocked: () => {
        store.dispatch(setAccountBlocked());
        broadcastAuthEvent('ACCOUNT_BLOCKED');
    },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

