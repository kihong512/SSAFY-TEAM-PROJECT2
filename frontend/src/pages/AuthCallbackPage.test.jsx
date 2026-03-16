import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AuthCallbackPage from './AuthCallbackPage';
import { AUTH_STATUS } from '../auth/authStatus';

const { navigateMock, useAuthMock } = vi.hoisted(() => ({
    navigateMock: vi.fn(),
    useAuthMock: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => navigateMock,
    };
});

vi.mock('../auth/useAuth', () => ({
    useAuth: useAuthMock,
}));

describe('AuthCallbackPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('routes MFA enrollment users to the intro page after callback', async () => {
        const refreshAuthStateMock = vi.fn().mockResolvedValue(AUTH_STATUS.MFA_ENROLL_REQUIRED);
        useAuthMock.mockReturnValue({
            refreshAuthState: refreshAuthStateMock,
        });

        render(
            <MemoryRouter initialEntries={['/auth/callback']}>
                <Routes>
                    <Route path="/auth/callback" element={<AuthCallbackPage />} />
                </Routes>
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(navigateMock).toHaveBeenCalledWith('/mfa/intro', { replace: true });
        });
        expect(refreshAuthStateMock).toHaveBeenCalledWith({ showLoading: false });
    });
});
