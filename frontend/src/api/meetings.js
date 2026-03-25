import { apiRequestWithRefresh } from '../lib/apiClient';

export async function getMeetings() {
    const response = await apiRequestWithRefresh('/api/v1/meetings');
    const meetingsList = Array.isArray(response) ? response : [];
    
    // Filter out IDs that were deleted on frontend (backend might still return them)
    // Convert all IDs to string to avoid type mismatch (number vs string)
    const deletedIds = JSON.parse(localStorage.getItem('deletedGroupIds') || '[]').map(String);
    
    return meetingsList.filter(m => {
        const mid = m.meetingId !== undefined && m.meetingId !== null ? String(m.meetingId) : String(m.id || '');
        return mid && !deletedIds.includes(mid);
    });
}

export function getMeetingDetail(meetingId) {
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}`);
}

export function getMeetingMembers(meetingId) {
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}/members`);
}

export function updateMeeting(meetingId, payload) {
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}`, {
        method: 'PATCH',
        body: payload,
    });
}

export function deleteMeeting(meetingId) {
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}`, {
        method: 'DELETE',
    });
}

export function createMeeting(payload) {
    return apiRequestWithRefresh('/api/v1/meetings', {
        method: 'POST',
        body: payload,
    });
}

export function joinMeeting(inviteCode) {
    return apiRequestWithRefresh('/api/v1/meetings/join', {
        method: 'POST',
        body: { inviteCode },
    });
}
