import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from './AuthContext';
import { useAuth } from './useAuth';

const { AuthApiErrorMock, authApiMock } = vi.hoisted(() => {
    class AuthApiErrorMock extends Error {
        constructor(message, { status = 500, data = null } = {}) {
            super(message);
            this.name = 'AuthApiError';
            this.status = status;
            this.data = data;
        }
    }

    return {
        AuthApiErrorMock,
        authApiMock: {
            getCurrentUser: vi.fn(),
            refreshSession: vi.fn(),
            getMfaChallenge: vi.fn(),
            verifyMfa: vi.fn(),
            enableMfa: vi.fn(),
            deferMfaEnrollment: vi.fn(),
            disableMfa: vi.fn(),
            logout: vi.fn(),
            startSocialLogin: vi.fn(),
            getMfaStatus: vi.fn(),
            startMfaSetup: vi.fn(),
            regenerateBackupCodes: vi.fn(),
        },
    };
});

vi.mock('./authApi', () => ({
    authApi: authApiMock,
    AuthApiError: AuthApiErrorMock,
    isAuthDevBypassEnabled: false,
}));

function StatusProbe() {
    const { status, user } = useAuth();
    return (
        <div>
            <span data-testid="status">{status}</span>
            <span data-testid="email">{user?.email ?? ''}</span>
        </div>
    );
}

describe('AuthProvider', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('marks the session as MFA enrollment required when the backend says so', async () => {
        authApiMock.getCurrentUser.mockResolvedValue({
            userId: 7,
            email: 'user@example.com',
            mfaEnrollmentRequired: true,
        });

        render(
            <MemoryRouter initialEntries={['/login']}>
                <AuthProvider>
                    <StatusProbe />
                </AuthProvider>
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByTestId('status')).toHaveTextContent('mfa_enroll_required');
        });
        expect(screen.getByTestId('email')).toHaveTextContent('user@example.com');
    });

    it('falls back to MFA pending when only a challenge is active', async () => {
        authApiMock.getCurrentUser.mockRejectedValue(new Error('unauthorized'));
        authApiMock.getMfaChallenge.mockResolvedValue({
            challengeActive: true,
            provider: 'google',
        });

        render(
            <MemoryRouter initialEntries={['/login']}>
                <AuthProvider>
                    <StatusProbe />
                </AuthProvider>
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByTestId('status')).toHaveTextContent('mfa_pending');
        });
    });

    it('refreshes the session on the login page when only the access token has expired', async () => {
        authApiMock.getCurrentUser
            .mockRejectedValueOnce(new AuthApiErrorMock('unauthorized', { status: 401 }));
        authApiMock.getCurrentUser.mockResolvedValueOnce({
            userId: 21,
            email: 'login-refresh@example.com',
            mfaEnrollmentRequired: false,
        });
        authApiMock.getMfaChallenge.mockResolvedValue({ challengeActive: false });
        authApiMock.refreshSession.mockResolvedValue(undefined);

        render(
            <MemoryRouter initialEntries={['/login']}>
                <AuthProvider>
                    <StatusProbe />
                </AuthProvider>
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByTestId('status')).toHaveTextContent('authenticated');
        });
        expect(screen.getByTestId('email')).toHaveTextContent('login-refresh@example.com');
        expect(authApiMock.refreshSession).toHaveBeenCalledTimes(1);
    });

    it('falls back to unauthenticated when refresh also fails on the login page', async () => {
        authApiMock.getCurrentUser
            .mockRejectedValueOnce(new AuthApiErrorMock('unauthorized', { status: 401 }));
        authApiMock.getMfaChallenge.mockResolvedValue({ challengeActive: false });
        authApiMock.refreshSession.mockRejectedValue(
            new AuthApiErrorMock('refresh failed', { status: 401 }),
        );

        render(
            <MemoryRouter initialEntries={['/login']}>
                <AuthProvider>
                    <StatusProbe />
                </AuthProvider>
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByTestId('status')).toHaveTextContent('unauthenticated');
        });
        expect(authApiMock.refreshSession).toHaveBeenCalledTimes(1);
    });

    it('refreshes the session on a protected route when only the access token has expired', async () => {
        authApiMock.getCurrentUser
            .mockRejectedValueOnce(new AuthApiErrorMock('unauthorized', { status: 401 }))
            .mockResolvedValueOnce({
                userId: 11,
                email: 'refresh-user@example.com',
                mfaEnrollmentRequired: false,
            });
        authApiMock.getMfaChallenge.mockResolvedValue({ challengeActive: false });
        authApiMock.refreshSession.mockResolvedValue(undefined);

        render(
            <MemoryRouter initialEntries={['/groups']}>
                <AuthProvider>
                    <StatusProbe />
                </AuthProvider>
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByTestId('status')).toHaveTextContent('authenticated');
        });
        expect(screen.getByTestId('email')).toHaveTextContent('refresh-user@example.com');
        expect(authApiMock.refreshSession).toHaveBeenCalledTimes(1);
    });
});
