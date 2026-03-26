import React, { StrictMode, act } from 'react';
import { screen, waitFor } from '@testing-library/react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProfileSecurityPage from './ProfileSecurityPage';

const { useAuthMock } = vi.hoisted(() => ({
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
    default: () => <div data-testid="mfa-setup-panel" />,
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
            expect(screen.getByText('DEFERRED')).toBeInTheDocument();
        });
        expect(screen.queryByText('보안 설정을 불러오고 있어요..')).not.toBeInTheDocument();
        expect(getMfaStatus).toHaveBeenCalledTimes(2);

        cleanup();
    });
});
