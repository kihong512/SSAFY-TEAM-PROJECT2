import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    deleteNotification,
    getNotifications,
    markAllNotificationsAsRead,
    markNotificationAsRead,
} from './notifications';
import { apiRequestWithRefresh } from '../lib/apiClient';

vi.mock('../lib/apiClient', () => ({
    apiRequestWithRefresh: vi.fn(),
}));

describe('notifications api', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('읽음 처리 엔드포인트를 올바르게 호출한다', async () => {
        apiRequestWithRefresh.mockResolvedValueOnce(null);

        await markNotificationAsRead(7);

        expect(apiRequestWithRefresh).toHaveBeenCalledWith('/api/v1/notifications/7/read', {
            method: 'PATCH',
        });
    });

    it('전체 읽음 처리 엔드포인트를 올바르게 호출한다', async () => {
        apiRequestWithRefresh.mockResolvedValueOnce(null);

        await markAllNotificationsAsRead();

        expect(apiRequestWithRefresh).toHaveBeenCalledWith('/api/v1/notifications/read-all', {
            method: 'PATCH',
        });
    });

    it('알림 목록 조회 엔드포인트를 호출한다', async () => {
        apiRequestWithRefresh.mockResolvedValueOnce([]);

        await getNotifications();

        expect(apiRequestWithRefresh).toHaveBeenCalledWith('/api/v1/notifications');
    });

    it('알림 삭제 엔드포인트를 호출한다', async () => {
        apiRequestWithRefresh.mockResolvedValueOnce(null);

        await deleteNotification(7);

        expect(apiRequestWithRefresh).toHaveBeenCalledWith('/api/v1/notifications/7', {
            method: 'DELETE',
        });
    });
});
