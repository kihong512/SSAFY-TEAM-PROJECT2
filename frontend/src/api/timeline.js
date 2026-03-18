import { apiRequestWithRefresh, createFormData } from '../lib/apiClient';

function buildTimelineQuery(params) {
    const searchParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '') {
            return;
        }

        if (Array.isArray(value)) {
            value.forEach((item) => {
                if (item) {
                    searchParams.append(key, item);
                }
            });
            return;
        }

        searchParams.set(key, String(value));
    });

    return searchParams.toString();
}

export function getTimelinePosts(meetingId, params = {}) {
    const query = buildTimelineQuery(params);
    const suffix = query ? `?${query}` : '';
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}/timeline${suffix}`);
}

export function createTimelinePost(meetingId, payload) {
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}/timeline`, {
        method: 'POST',
        body: createFormData(payload),
    });
}

export function updateTimelinePost(meetingId, postId, payload) {
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}/timeline/${postId}`, {
        method: 'PATCH',
        body: createFormData(payload),
    });
}

export function deleteTimelinePost(meetingId, postId) {
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}/timeline/${postId}`, {
        method: 'DELETE',
    });
}

export function getTimelineComments(meetingId, postId) {
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}/timeline/${postId}/comments`);
}

export function createTimelineComment(meetingId, postId, payload) {
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}/timeline/${postId}/comments`, {
        method: 'POST',
        body: payload,
    });
}

export function updateTimelineComment(meetingId, postId, commentId, payload) {
    return apiRequestWithRefresh(
        `/api/v1/meetings/${meetingId}/timeline/${postId}/comments/${commentId}`,
        {
            method: 'PATCH',
            body: payload,
        },
    );
}

export function deleteTimelineComment(meetingId, postId, commentId) {
    return apiRequestWithRefresh(
        `/api/v1/meetings/${meetingId}/timeline/${postId}/comments/${commentId}`,
        {
            method: 'DELETE',
        },
    );
}
