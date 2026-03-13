import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RootRedirect } from './AuthRoutes';
import { AUTH_STATUS } from './authStatus';

const { useAuthMock } = vi.hoisted(() => ({
    useAuthMock: vi.fn(),
}));

vi.mock('./useAuth', () => ({
    useAuth: useAuthMock,
}));

describe('RootRedirect', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('sends first-login users to the MFA intro page', () => {
        useAuthMock.mockReturnValue({ status: AUTH_STATUS.MFA_ENROLL_REQUIRED });

        render(
            <MemoryRouter initialEntries={['/']}>
                <Routes>
                    <Route path="/" element={<RootRedirect />} />
                    <Route path="/mfa/intro" element={<div>MFA Intro</div>} />
                    <Route path="/groups" element={<div>Groups</div>} />
                    <Route path="/mfa/verify" element={<div>MFA Verify</div>} />
                    <Route path="/onboarding" element={<div>Onboarding</div>} />
                </Routes>
            </MemoryRouter>,
        );

        expect(screen.getByText('MFA Intro')).toBeInTheDocument();
    });
});
