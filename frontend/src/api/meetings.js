import { apiRequestWithRefresh } from '../lib/apiClient';

export async function getMeetings(memberLimit, sortBy) {
    const searchParams = new URLSearchParams();
    if (Number.isInteger(memberLimit) && memberLimit > 0) {
        searchParams.set('memberLimit', String(memberLimit));
    }
    if (typeof sortBy === 'string' && sortBy.trim()) {
        searchParams.set('sortBy', sortBy.trim());
    }

    const requestPath = searchParams.toString()
        ? `/api/v1/meetings?${searchParams.toString()}`
        : '/api/v1/meetings';
    const response = await apiRequestWithRefresh(requestPath);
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
