import React, { useEffect, useState } from 'react';
import { authApi, isAuthDevBypassEnabled } from './authApi';
import { AuthContext } from './authContextValue';
import { AUTH_STATUS } from './authStatus';

export function AuthProvider({ children }) {
    const [status, setStatus] = useState(AUTH_STATUS.LOADING);
    const [user, setUser] = useState(null);
    const [mfaChallenge, setMfaChallenge] = useState(null);

    async function refreshAuthState({ showLoading = true } = {}) {
        if (showLoading) {
            setStatus(AUTH_STATUS.LOADING);
        }

        try {
            const currentUser = await authApi.getCurrentUser();
            setUser(currentUser);
            setMfaChallenge(null);
            setStatus(AUTH_STATUS.AUTHENTICATED);
            return AUTH_STATUS.AUTHENTICATED;
        } catch {
            try {
                const challenge = await authApi.getMfaChallenge();

                if (challenge?.challengeActive) {
                    setUser(null);
                    setMfaChallenge(challenge);
                    setStatus(AUTH_STATUS.MFA_PENDING);
                    return AUTH_STATUS.MFA_PENDING;
                }
            } catch {
                // Fall through to the unauthenticated state when the API is unavailable.
            }

            setUser(null);
            setMfaChallenge(null);
            setStatus(AUTH_STATUS.UNAUTHENTICATED);
            return AUTH_STATUS.UNAUTHENTICATED;
        }
    }

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            refreshAuthState();
        }, 0);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, []);

    async function verifyMfa(input) {
        await authApi.verifyMfa(input);
        return refreshAuthState();
    }

    async function enableMfa(input) {
        const result = await authApi.enableMfa(input);
        await refreshAuthState({ showLoading: false });
        return result;
    }

    async function disableMfa(input) {
        await authApi.disableMfa(input);
        await refreshAuthState({ showLoading: false });
    }

    async function logout() {
        await authApi.logout();
        setUser(null);
        setMfaChallenge(null);
        setStatus(AUTH_STATUS.UNAUTHENTICATED);
    }

    const value = {
        status,
        user,
        mfaChallenge,
        devBypassEnabled: isAuthDevBypassEnabled,
        isAuthenticated: status === AUTH_STATUS.AUTHENTICATED,
        isMfaPending: status === AUTH_STATUS.MFA_PENDING,
        refreshAuthState,
        startSocialLogin: authApi.startSocialLogin,
        verifyMfa,
        getMfaStatus: authApi.getMfaStatus,
        startMfaSetup: authApi.startMfaSetup,
        enableMfa,
        regenerateBackupCodes: authApi.regenerateBackupCodes,
        disableMfa,
        logout,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
