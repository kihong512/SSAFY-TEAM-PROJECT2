import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    createTimelinePost,
    getTimelinePosts,
} from './timeline';
import { apiRequestWithRefresh } from '../lib/apiClient';

vi.mock('../lib/apiClient', async () => {
    const actual = await vi.importActual('../lib/apiClient');
    return {
        ...actual,
        apiRequestWithRefresh: vi.fn(),
    };
});

describe('timeline api', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('해시태그 배열을 반복 쿼리로 직렬화한다', async () => {
        apiRequestWithRefresh.mockResolvedValueOnce([]);

        await getTimelinePosts(3, {
            startDate: '2026-03-01',
            endDate: '2026-03-10',
            hashtag: ['#봄', '#여행'],
        });

        expect(apiRequestWithRefresh).toHaveBeenCalledWith(
            '/api/v1/meetings/3/timeline?startDate=2026-03-01&endDate=2026-03-10&hashtag=%23%EB%B4%84&hashtag=%23%EC%97%AC%ED%96%89',
        );
    });

    it('게시글 생성 시 multipart FormData를 전송한다', async () => {
        const file = new File(['hello'], 'photo.png', { type: 'image/png' });
        apiRequestWithRefresh.mockResolvedValueOnce({ postId: 11 });

        await createTimelinePost(9, {
            title: '봄 소풍',
            roadAddress: '서울특별시 강남구',
            date: '2026-03-18',
            time: '12:30:00',
            hashtags: ['#봄'],
            images: [file],
        });

        const [, options] = apiRequestWithRefresh.mock.calls[0];

        expect(apiRequestWithRefresh).toHaveBeenCalledWith(
            '/api/v1/meetings/9/timeline',
            expect.objectContaining({
                method: 'POST',
                body: expect.any(FormData),
            }),
        );
        expect(options.body.get('title')).toBe('봄 소풍');
        expect(options.body.getAll('hashtags')).toEqual(['#봄']);
        expect(options.body.getAll('images')).toHaveLength(1);
    });
});
