import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import AuthLoadingScreen from './AuthLoadingScreen';
import { AUTH_STATUS } from './authStatus';
import { useAuth } from './useAuth';

export function RootRedirect() {
    const { status } = useAuth();

    if (status === AUTH_STATUS.LOADING) {
        return <AuthLoadingScreen />;
    }

    if (status === AUTH_STATUS.AUTHENTICATED) {
        return <Navigate to="/groups" replace />;
    }

    if (status === AUTH_STATUS.MFA_PENDING) {
        return <Navigate to="/mfa/verify" replace />;
    }

    if (status === AUTH_STATUS.MFA_ENROLL_REQUIRED) {
        return <Navigate to="/mfa/intro" replace />;
    }

    return <Navigate to="/onboarding" replace />;
}

export function PublicOnlyRoute() {
    const { status } = useAuth();
    const location = useLocation();

    if (location.pathname === '/auth/callback') {
        return <Outlet />;
    }

    if (status === AUTH_STATUS.LOADING) {
        return <AuthLoadingScreen />;
    }

    if (status === AUTH_STATUS.AUTHENTICATED) {
        return <Navigate to="/groups" replace />;
    }

    if (status === AUTH_STATUS.MFA_PENDING) {
        return <Navigate to="/mfa/verify" replace />;
    }

    if (status === AUTH_STATUS.MFA_ENROLL_REQUIRED) {
        return <Navigate to="/mfa/intro" replace />;
    }

    return <Outlet />;
}

export function ProtectedRoute() {
    const { status } = useAuth();

    if (status === AUTH_STATUS.LOADING) {
        return <AuthLoadingScreen />;
    }

    if (status === AUTH_STATUS.AUTHENTICATED) {
        return <Outlet />;
    }

    if (status === AUTH_STATUS.MFA_PENDING) {
        return <Navigate to="/mfa/verify" replace />;
    }

    if (status === AUTH_STATUS.MFA_ENROLL_REQUIRED) {
        return <Navigate to="/mfa/intro" replace />;
    }

    return <Navigate to="/onboarding" replace />;
}

export function MfaPendingRoute() {
    const { status } = useAuth();

    if (status === AUTH_STATUS.LOADING) {
        return <AuthLoadingScreen />;
    }

    if (status === AUTH_STATUS.MFA_PENDING) {
        return <Outlet />;
    }

    if (status === AUTH_STATUS.AUTHENTICATED) {
        return <Navigate to="/groups" replace />;
    }

    return <Navigate to="/login" replace />;
}

export function MfaEnrollmentRoute() {
    const { status } = useAuth();

    if (status === AUTH_STATUS.LOADING) {
        return <AuthLoadingScreen />;
    }

    if (status === AUTH_STATUS.MFA_ENROLL_REQUIRED) {
        return <Outlet />;
    }

    if (status === AUTH_STATUS.MFA_PENDING) {
        return <Navigate to="/mfa/verify" replace />;
    }

    if (status === AUTH_STATUS.AUTHENTICATED) {
        return <Navigate to="/groups" replace />;
    }

    return <Navigate to="/login" replace />;
}
