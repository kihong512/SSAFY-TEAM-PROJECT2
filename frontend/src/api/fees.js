import { apiRequestWithRefresh } from '../lib/apiClient';

export function getMeetingFees(meetingId) {
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}/fees`);
}

export function createSettlement(meetingId, payload) {
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}/settlements`, {
        method: 'POST',
        body: payload,
    });
}

export function completeSettlementPayment(meetingId, feeEventId, memberId, payload) {
    return apiRequestWithRefresh(`/api/v1/meetings/${meetingId}/settlements/${feeEventId}/members/${memberId}`, {
        method: 'PATCH',
        body: payload,
    });
}
