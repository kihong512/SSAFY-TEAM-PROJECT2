import { apiRequestWithRefresh } from '../lib/apiClient';

function buildQueryString(params) {
    const searchParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            searchParams.set(key, String(value));
        }
    });

    return searchParams.toString();
}

export function getMyAccounts() {
    return apiRequestWithRefresh('/api/v1/accounts/me');
}

export function getAccountTransactions(accountId, params) {
    return apiRequestWithRefresh(
        `/api/v1/accounts/${accountId}/transactions?${buildQueryString(params)}`,
    );
}

export function sendAccountVerification(accountId) {
    return apiRequestWithRefresh(`/api/v1/accounts/${accountId}/verify/send`, {
        method: 'POST',
    });
}

export function confirmAccountVerification(accountId, payload) {
    return apiRequestWithRefresh(`/api/v1/accounts/${accountId}/verify/confirm`, {
        method: 'POST',
        body: payload,
    });
}

export function transferAccount(accountId, payload) {
    return apiRequestWithRefresh(`/api/v1/accounts/${accountId}/transfer`, {
        method: 'POST',
        body: payload,
    });
}

export function getMeetingTransactions(meetingId, params) {
    return apiRequestWithRefresh(
        `/api/v1/meetings/${meetingId}/account/transactions?${buildQueryString(params)}`,
    );
}

export function getMeetingTransactionCalendar(meetingId, params) {
    return apiRequestWithRefresh(
        `/api/v1/meetings/${meetingId}/account/transactions/calendar?${buildQueryString(params)}`,
    );
}
