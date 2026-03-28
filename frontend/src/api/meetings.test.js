import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMeetings } from './meetings';
import { apiRequestWithRefresh } from '../lib/apiClient';

vi.mock('../lib/apiClient', () => ({
    apiRequestWithRefresh: vi.fn(),
}));

describe('meetings api', () => {
    afterEach(() => {
        vi.clearAllMocks();
        window.localStorage.clear();
    });

    it('memberLimit과 정렬 옵션이 있으면 모임 목록 요청에 쿼리로 포함한다', async () => {
        apiRequestWithRefresh.mockResolvedValueOnce([]);

        await getMeetings(10, 'latestTransaction');

        expect(apiRequestWithRefresh).toHaveBeenCalledWith('/api/v1/meetings?memberLimit=10&sortBy=latestTransaction');
    });

    it('삭제된 모임은 목록에서 제외한다', async () => {
        window.localStorage.setItem('deletedGroupIds', JSON.stringify([2]));
        apiRequestWithRefresh.mockResolvedValueOnce([
            { meetingId: 1, title: '첫 모임' },
            { meetingId: 2, title: '삭제된 모임' },
        ]);

        const meetings = await getMeetings(10);

        expect(meetings).toEqual([{ meetingId: 1, title: '첫 모임' }]);
    });
});
