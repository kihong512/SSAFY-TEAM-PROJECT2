import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAutoTransfer } from './autotransfers';
import { apiRequestWithRefresh } from '../lib/apiClient';

vi.mock('../lib/apiClient', () => ({
    apiRequestWithRefresh: vi.fn(),
}));

describe('auto transfer api', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('자동이체 생성 요청 본문을 그대로 전달한다', async () => {
        const payload = {
            meetingId: 4,
            depositBankCode: '001',
            depositAccountNo: '1234567890123',
            amount: 50000,
            transferDay: 25,
        };

        apiRequestWithRefresh.mockResolvedValueOnce({ autoTransferId: 1 });

        await createAutoTransfer(payload);

        expect(apiRequestWithRefresh).toHaveBeenCalledWith('/api/v1/auto-transfers', {
            method: 'POST',
            body: payload,
        });
    });
});
