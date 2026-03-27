import { apiRequestWithRefresh } from '../lib/apiClient';

export function getNotifications() {
    return apiRequestWithRefresh('/api/v1/notifications');
}

export function markNotificationAsRead(notificationId) {
    return apiRequestWithRefresh(`/api/v1/notifications/${notificationId}/read`, {
        method: 'PATCH',
    });
}

export function markAllNotificationsAsRead() {
    return apiRequestWithRefresh('/api/v1/notifications/read-all', {
        method: 'PATCH',
    });
}

export function deleteNotification(notificationId) {
    return apiRequestWithRefresh(`/api/v1/notifications/${notificationId}`, {
        method: 'DELETE',
    });
}
