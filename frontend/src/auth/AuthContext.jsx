import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AuthApiError, authApi, isAuthDevBypassEnabled } from './authApi';
import { AuthContext } from './authContextValue';
import { AUTH_STATUS } from './authStatus';

function isPublicBootstrapPath(pathname) {
    return (
        pathname === '/login' ||
        pathname === '/onboarding' ||
        pathname === '/auth/callback' ||
        pathname.startsWith('/mfa/')
    );
}

export function AuthProvider({ children }) {
    const location = useLocation();
    const skipInitialRefreshRef = useRef(location.pathname === '/auth/callback');
    const allowInitialRefreshRef = useRef(!isPublicBootstrapPath(location.pathname));
    const [status, setStatus] = useState(AUTH_STATUS.LOADING);
    const [user, setUser] = useState(null);
    const [mfaChallenge, setMfaChallenge] = useState(null);

    const applyAuthenticatedState = useCallback((currentUser) => {
        setUser(currentUser);
        setMfaChallenge(null);

        if (currentUser?.mfaEnrollmentRequired) {
            setStatus(AUTH_STATUS.MFA_ENROLL_REQUIRED);
            return AUTH_STATUS.MFA_ENROLL_REQUIRED;
        }

        setStatus(AUTH_STATUS.AUTHENTICATED);
        return AUTH_STATUS.AUTHENTICATED;
    }, []);

    const applyMfaPendingState = useCallback((challenge) => {
        setUser(null);
        setMfaChallenge(challenge);
        setStatus(AUTH_STATUS.MFA_PENDING);
        return AUTH_STATUS.MFA_PENDING;
    }, []);

    const applyUnauthenticatedState = useCallback(() => {
        setUser(null);
        setMfaChallenge(null);
        setStatus(AUTH_STATUS.UNAUTHENTICATED);
        return AUTH_STATUS.UNAUTHENTICATED;
    }, []);

    const refreshAuthState = useCallback(async ({ showLoading = true, allowRefresh = false } = {}) => {
        if (showLoading) {
            setStatus(AUTH_STATUS.LOADING);
        }

        try {
            const currentUser = await authApi.getCurrentUser();
            return applyAuthenticatedState(currentUser);
        } catch (error) {
            try {
                const challenge = await authApi.getMfaChallenge();

                if (challenge?.challengeActive) {
                    return applyMfaPendingState(challenge);
                }
            } catch {
                // Fall through to the unauthenticated state when the API is unavailable.
            }

            if (allowRefresh && error instanceof AuthApiError && error.status === 401) {
                try {
                    await authApi.refreshSession();
                    const currentUser = await authApi.getCurrentUser();
                    return applyAuthenticatedState(currentUser);
                } catch {
                    // Fall through to the unauthenticated state when session refresh fails.
                }
            }

            return applyUnauthenticatedState();
        }
    }, [applyAuthenticatedState, applyMfaPendingState, applyUnauthenticatedState]);

    useEffect(() => {
        if (skipInitialRefreshRef.current) {
            return undefined;
        }

        const timeoutId = window.setTimeout(() => {
            refreshAuthState({ allowRefresh: allowInitialRefreshRef.current });
        }, 0);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [refreshAuthState]);

    async function verifyMfa(input) {
        await authApi.verifyMfa(input);
        return refreshAuthState();
    }

    async function enableMfa(input) {
        return authApi.enableMfa(input);
    }

    async function deferMfaEnrollment() {
        await authApi.deferMfaEnrollment();
        return refreshAuthState({ showLoading: false });
    }

    async function disableMfa(input) {
        await authApi.disableMfa(input);
    }

    async function logout() {
        await authApi.logout();
        setUser(null);
        setMfaChallenge(null);
        setStatus(AUTH_STATUS.UNAUTHENTICATED);
    }

    async function withdrawUser() {
        await authApi.withdrawUser();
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
        isMfaEnrollRequired: status === AUTH_STATUS.MFA_ENROLL_REQUIRED,
        isMfaPending: status === AUTH_STATUS.MFA_PENDING,
        refreshAuthState,
        startSocialLogin: authApi.startSocialLogin,
        verifyMfa,
        getMfaStatus: authApi.getMfaStatus,
        startMfaSetup: authApi.startMfaSetup,
        enableMfa,
        deferMfaEnrollment,
        regenerateBackupCodes: authApi.regenerateBackupCodes,
        disableMfa,
        logout,
        withdrawUser,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
