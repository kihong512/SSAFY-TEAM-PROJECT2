import { apiRequestWithRefresh } from '../lib/apiClient';

export function getAutoTransfers() {
    return apiRequestWithRefresh('/api/v1/auto-transfers');
}

export function createAutoTransfer(payload) {
    return apiRequestWithRefresh('/api/v1/auto-transfers', {
        method: 'POST',
        body: payload,
    });
}

export function cancelAutoTransfer(autoTransferId) {
    return apiRequestWithRefresh(`/api/v1/auto-transfers/${autoTransferId}`, {
        method: 'DELETE',
    });
}
