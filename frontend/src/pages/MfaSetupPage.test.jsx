import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MfaSetupPage from './MfaSetupPage';

const { useAuthMock } = vi.hoisted(() => ({
    useAuthMock: vi.fn(),
}));

vi.mock('../auth/useAuth', () => ({
    useAuth: useAuthMock,
}));

vi.mock('../auth/authApi', () => ({
    mockAuthFixtures: {
        otpCode: '123456',
    },
}));

function renderPage() {
    return render(
        <MemoryRouter initialEntries={['/mfa/setup']}>
            <MfaSetupPage />
        </MemoryRouter>,
    );
}

describe('MfaSetupPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('does not request setup data on mount', () => {
        const startMfaSetup = vi.fn();

        useAuthMock.mockReturnValue({
            devBypassEnabled: false,
            deferMfaEnrollment: vi.fn(),
            enableMfa: vi.fn(),
            refreshAuthState: vi.fn(),
            startMfaSetup,
            user: { email: 'user@example.com' },
        });

        renderPage();

        expect(startMfaSetup).not.toHaveBeenCalled();
        expect(screen.getByText('QR 코드 생성 버튼을 눌러 OTP 등록을 시작해 주세요.')).toBeInTheDocument();
    });

    it('requests setup data once when the user clicks the button', async () => {
        const user = userEvent.setup();
        const startMfaSetup = vi.fn().mockResolvedValue({
            manualKey: 'ABCD-EFGH-IJKL-MNOP',
            expiresAt: '2026-03-12T12:00:00.000Z',
            otpauthUrl: 'otpauth://totp/Ttomodachi:user@example.com?secret=ABCDEFGHIJKLMNOP',
        });

        useAuthMock.mockReturnValue({
            devBypassEnabled: false,
            deferMfaEnrollment: vi.fn(),
            enableMfa: vi.fn(),
            refreshAuthState: vi.fn(),
            startMfaSetup,
            user: { email: 'user@example.com' },
        });

        renderPage();

        await user.click(screen.getByRole('button', { name: 'QR 코드 생성' }));

        await waitFor(() => {
            expect(startMfaSetup).toHaveBeenCalledTimes(1);
        });
        expect(screen.getByText('ABCD-EFGH-IJKL-MNOP')).toBeInTheDocument();
    });

    it('shows an error and allows retry after setup bootstrap fails', async () => {
        const user = userEvent.setup();
        const startMfaSetup = vi
            .fn()
            .mockRejectedValueOnce(new Error('보안 토큰을 준비하지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.'))
            .mockResolvedValueOnce({
                manualKey: 'QWER-TYUI-OPAS-DFGH',
                expiresAt: '2026-03-12T12:10:00.000Z',
                otpauthUrl: 'otpauth://totp/Ttomodachi:user@example.com?secret=QWERTYUIOPASDFGH',
            });

        useAuthMock.mockReturnValue({
            devBypassEnabled: false,
            deferMfaEnrollment: vi.fn(),
            enableMfa: vi.fn(),
            refreshAuthState: vi.fn(),
            startMfaSetup,
            user: { email: 'user@example.com' },
        });

        renderPage();

        await user.click(screen.getByRole('button', { name: 'QR 코드 생성' }));

        await waitFor(() => {
            expect(screen.getByText('보안 토큰을 준비하지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.')).toBeInTheDocument();
        });

        await user.click(screen.getByRole('button', { name: '다시 시도' }));

        await waitFor(() => {
            expect(startMfaSetup).toHaveBeenCalledTimes(2);
        });
        expect(screen.getByText('QWER-TYUI-OPAS-DFGH')).toBeInTheDocument();
    });
});
