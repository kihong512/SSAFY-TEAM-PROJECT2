import { apiRequestWithRefresh } from '../lib/apiClient';

export function getMeetingDashboard(meetingId, memberLimit = 5) {
    const searchParams = new URLSearchParams({
        memberLimit: String(memberLimit),
    });

    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}/dashboard?${searchParams.toString()}`);
}
