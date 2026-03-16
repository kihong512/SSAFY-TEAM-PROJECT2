import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from './AuthContext';
import { useAuth } from './useAuth';

const { authApiMock } = vi.hoisted(() => ({
    authApiMock: {
        getCurrentUser: vi.fn(),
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
}));

vi.mock('./authApi', () => ({
    authApi: authApiMock,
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
});
