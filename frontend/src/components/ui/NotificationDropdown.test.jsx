import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import NotificationDropdown from './NotificationDropdown';
import {
    getNotifications,
    markNotificationAsRead,
} from '../../api/notifications';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
    };
});

vi.mock('../../api/notifications', () => ({
    getNotifications: vi.fn(),
    markAllNotificationsAsRead: vi.fn(),
    markNotificationAsRead: vi.fn(),
}));

vi.mock('../../lib/formatters', () => ({
    formatRelativeTime: () => '방금 전',
}));

describe('NotificationDropdown', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('알림 클릭 시 읽음 처리 후 보정된 경로로 이동한다', async () => {
        const user = userEvent.setup();

        getNotifications.mockResolvedValue([
            {
                notificationId: 1,
                type: 'REMITTANCE',
                title: '송금 완료',
                body: '테스트 계좌로 송금이 완료되었습니다.',
                isRead: false,
                targetUrl: '/account/transfer',
                createdAt: '2026-03-25T09:00:00',
            },
        ]);
        markNotificationAsRead.mockResolvedValue(null);

        render(
            <MemoryRouter>
                <NotificationDropdown />
            </MemoryRouter>,
        );

        await user.click(screen.getByRole('button', { name: '알림' }));

        await waitFor(() => {
            expect(screen.getByText('송금 완료')).toBeInTheDocument();
        });

        await user.click(screen.getByText('송금 완료'));

        await waitFor(() => {
            expect(markNotificationAsRead).toHaveBeenCalledWith(1);
            expect(mockNavigate).toHaveBeenCalledWith('/profile/transfer');
        });
    });
});
