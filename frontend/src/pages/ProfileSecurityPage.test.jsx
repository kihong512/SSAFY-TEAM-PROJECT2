import React, { StrictMode, act } from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProfileSecurityPage from './ProfileSecurityPage';

const { mfaSetupPanelSpy, useAuthMock } = vi.hoisted(() => ({
    mfaSetupPanelSpy: vi.fn(),
    useAuthMock: vi.fn(),
}));

vi.mock('../auth/useAuth', () => ({
    useAuth: useAuthMock,
}));

vi.mock('../components/ui/NotificationDropdown', () => ({
    default: () => null,
}));

vi.mock('../components/ui/GroupContextMenu', () => ({
    default: () => null,
}));

vi.mock('./MfaRecoveryCodesPanel', () => ({
    default: () => null,
}));

vi.mock('./MfaSetupPanel', () => ({
    default: (props) => {
        mfaSetupPanelSpy(props);

        return (
            <div data-testid="mfa-setup-panel">
                <button type="button" data-testid="mock-setup-start" onClick={props.onStartSetup}>
                    등록 시작
                </button>
                <div data-testid="mock-setup-state">{props.setupState ?? ''}</div>
                <div data-testid="mock-setup-manual-key">{props.setupData?.manualKey ?? ''}</div>
                <div data-testid="mock-setup-error-message">{props.errorMessage ?? ''}</div>
            </div>
        );
    },
}));

function createStrictModeRoot() {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    return {
        container,
        root,
        cleanup() {
            act(() => {
                root.unmount();
            });
            container.remove();
        },
    };
}

describe('ProfileSecurityPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    });

    it('handles delayed MFA status loading safely in StrictMode', async () => {
        const getMfaStatus = vi.fn().mockImplementation(
            () =>
                new Promise((resolve) => {
                    window.setTimeout(() => {
                        resolve({
                            enabled: false,
                            enrollmentStatus: 'DEFERRED',
                            backupCodesRemaining: 0,
                            trustedDeviceSupported: true,
                        });
                    }, 0);
                }),
        );

        useAuthMock.mockReturnValue({
            devBypassEnabled: false,
            disableMfa: vi.fn(),
            enableMfa: vi.fn(),
            getMfaStatus,
            refreshAuthState: vi.fn(),
            regenerateBackupCodes: vi.fn(),
            startMfaSetup: vi.fn(),
            user: { email: 'user@example.com' },
        });

        const { cleanup, root } = createStrictModeRoot();

        await act(async () => {
            root.render(
                <StrictMode>
                    <MemoryRouter initialEntries={['/profile/security']}>
                        <ProfileSecurityPage />
                    </MemoryRouter>
                </StrictMode>,
            );
        });

        await waitFor(() => {
            expect(screen.getByTestId('mfa-setup-panel')).toBeInTheDocument();
        });
        expect(screen.queryByText('보안 설정을 불러오고 있어요..')).not.toBeInTheDocument();
        expect(getMfaStatus).toHaveBeenCalledTimes(2);

        cleanup();
    });

    it('passes setup state to the setup panel when setup starts', async () => {
        const getMfaStatus = vi.fn().mockResolvedValue({
            enabled: false,
            enrollmentStatus: 'DEFERRED',
            backupCodesRemaining: 0,
            trustedDeviceSupported: true,
        });
        const startMfaSetup = vi.fn().mockResolvedValue({
            manualKey: 'ABCD-EFGH-IJKL-MNOP',
            expiresAt: '2026-03-26T10:00:00.000Z',
            otpauthUrl: 'otpauth://totp/Ttomodachi:user@example.com?secret=ABCDEFGHIJKLMNOP',
        });

        useAuthMock.mockReturnValue({
            devBypassEnabled: false,
            disableMfa: vi.fn(),
            enableMfa: vi.fn(),
            getMfaStatus,
            refreshAuthState: vi.fn(),
            regenerateBackupCodes: vi.fn(),
            startMfaSetup,
            user: { email: 'user@example.com' },
        });

        const { cleanup, root } = createStrictModeRoot();

        await act(async () => {
            root.render(
                <StrictMode>
                    <MemoryRouter initialEntries={['/profile/security']}>
                        <ProfileSecurityPage />
                    </MemoryRouter>
                </StrictMode>,
            );
        });

        fireEvent.click(screen.getByTestId('mock-setup-start'));

        await waitFor(() => {
            expect(startMfaSetup).toHaveBeenCalledTimes(1);
        });
        await waitFor(() => {
            expect(screen.getByTestId('mock-setup-state')).toHaveTextContent('ready');
        });
        expect(screen.getByTestId('mock-setup-manual-key')).toHaveTextContent('ABCD-EFGH-IJKL-MNOP');
        expect(mfaSetupPanelSpy).toHaveBeenCalled();

        cleanup();
    });
});
