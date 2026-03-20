import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TimelinePage from './TimelinePage';
import { getTimelinePosts } from '../api/timeline';
import { useMeetingQueryParam } from '../hooks/useMeetingQueryParam';

vi.mock('../api/timeline', () => ({
    getTimelinePosts: vi.fn(),
    createTimelineComment: vi.fn(),
    createTimelinePost: vi.fn(),
    deleteTimelineComment: vi.fn(),
    deleteTimelinePost: vi.fn(),
    updateTimelineComment: vi.fn(),
    updateTimelinePost: vi.fn(),
}));

vi.mock('../hooks/useMeetingQueryParam', () => ({
    useMeetingQueryParam: vi.fn(),
}));

vi.mock('../auth/useAuth', () => ({
    useAuth: () => ({
        user: { userId: 1, name: '김싸피' },
    }),
}));

vi.mock('../lib/kakaoMaps', () => ({
    loadKakaoMapsSdk: vi.fn().mockResolvedValue({}),
}));

vi.mock('../components/ui/NotificationDropdown', () => ({
    default: () => <div>알림</div>,
}));

vi.mock('../components/ui/GroupContextMenu', () => ({
    default: () => <div>메뉴</div>,
}));

describe('TimelinePage', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('기존 타임라인 카드 UI에 실데이터를 렌더링한다', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '또모다치 여름 모임', role: 'OWNER' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: '또모다치 여름 모임', role: 'OWNER' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([
            {
                postId: 10,
                authorId: 1,
                authorName: '김싸피',
                title: '광안리 산책',
                postDate: '2026-03-18T13:20:00',
                roadAddress: '부산 수영구 광안해변로 219',
                address: '부산 수영구 광안해변로 219',
                content: '바다 보면서 산책했어요.',
                spentAmount: 15000,
                latitude: 35.153,
                longitude: 129.118,
                images: ['/uploads/timeline-1.jpg'],
                hashtags: ['#봄'],
                comments: [
                    {
                        commentId: 3,
                        userId: 1,
                        authorName: '김싸피',
                        content: '다음에 또 가요.',
                        createdAt: '2026-03-18T13:30:00',
                    },
                ],
            },
        ]);

        render(
            <MemoryRouter initialEntries={['/timeline?groupId=1']}>
                <TimelinePage />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByText('광안리 산책')).toBeInTheDocument();
        });

        expect(screen.getByText('또모다치 여름 모임')).toBeInTheDocument();
        expect(screen.getByText('지도')).toBeInTheDocument();
        expect(screen.getByText(/바다 보면서 산책했어요/)).toBeInTheDocument();
    });
});
