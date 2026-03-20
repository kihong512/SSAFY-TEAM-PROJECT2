import { apiRequestWithRefresh } from '../lib/apiClient';

export function getMeetings() {
    return apiRequestWithRefresh('/api/v1/meetings');
}

export function getMeetingDetail(meetingId) {
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}`);
}

export function getMeetingMembers(meetingId) {
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}/members`);
}

export function createMeeting(payload) {
    return apiRequestWithRefresh('/api/v1/meetings', {
        method: 'POST',
        body: payload,
    });
}
