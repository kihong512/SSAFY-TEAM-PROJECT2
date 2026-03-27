import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
        user: { userId: 1, name: '김코딩' },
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
    let scrollIntoViewMock;

    beforeEach(() => {
        scrollIntoViewMock = vi.fn();
        Element.prototype.scrollIntoView = scrollIntoViewMock;
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    it('기존 타임라인 카드 UI에 실데이터를 렌더링한다', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '테스트 여행 모임', role: 'OWNER' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: '테스트 여행 모임', role: 'OWNER' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([
            {
                postId: 10,
                authorId: 1,
                authorName: '김코딩',
                title: '광안리 산책',
                postDate: '2026-03-18T13:20:00',
                roadAddress: '부산 수영구 광안해변로 219',
                address: '부산 수영구 광안해변로 219',
                content: '바다 보면 너무 좋았어',
                spentAmount: 15000,
                latitude: 35.153,
                longitude: 129.118,
                images: ['/uploads/timeline-1.jpg'],
                hashtags: ['#여행'],
                comments: [
                    {
                        commentId: 3,
                        userId: 1,
                        authorName: '김코딩',
                        content: '다음에도 가자',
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

        expect(screen.getByText('테스트 여행 모임')).toBeInTheDocument();
        expect(screen.getByText('지도')).toBeInTheDocument();
        expect(screen.getByText(/바다 보면 너무 좋았어/)).toBeInTheDocument();
    });

    it('소비내역에서 넘어온 거래 고유번호로 해당 타임라인 카드에 포커스한다', async () => {
        const setSearchParams = vi.fn();

        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '테스트 모임', role: 'OWNER' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1&transactionUniqueNo=TX-FOCUS'),
            selectedMeeting: { meetingId: 1, title: '테스트 모임', role: 'OWNER' },
            selectedMeetingId: 1,
            setSearchParams,
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([
            {
                postId: 11,
                authorId: 1,
                authorName: '김코딩',
                title: 'CGV 대전탄방',
                postDate: '2026-03-27T19:00:00',
                roadAddress: '대전 서구 문정로 85',
                address: '대전 서구 문정로 85',
                content: '',
                spentAmount: 15000,
                latitude: 36.3470384080283,
                longitude: 127.388833434095,
                transactionUniqueNo: 'TX-FOCUS',
                images: [],
                hashtags: [],
                comments: [],
            },
        ]);

        render(
            <MemoryRouter initialEntries={['/timeline?groupId=1&transactionUniqueNo=TX-FOCUS']}>
                <TimelinePage />
            </MemoryRouter>,
        );

        const titleNode = await screen.findByText('CGV 대전탄방');

        await waitFor(() => {
            expect(scrollIntoViewMock).toHaveBeenCalled();
        });

        expect(titleNode.closest('.timeline-item')).toHaveClass('timeline-item-linked');
        expect(setSearchParams).toHaveBeenCalled();
    });

    it('모임 멤버이면 작성자가 아니어도 게시글 수정/삭제 버튼을 볼 수 있다', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '테스트 모임', role: 'MEMBER' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: '테스트 모임', role: 'MEMBER' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([
            {
                postId: 12,
                authorId: 2,
                authorName: '박모임',
                title: '다른 사람이 쓴 글',
                postDate: '2026-03-27T19:00:00',
                roadAddress: '서울 강남구 테헤란로 212',
                address: '서울 강남구 테헤란로 212',
                content: '모임 멤버라면 함께 관리할 수 있어야 합니다.',
                spentAmount: 20000,
                latitude: 37.5012743,
                longitude: 127.039585,
                images: [],
                hashtags: [],
                comments: [],
            },
        ]);

        render(
            <MemoryRouter initialEntries={['/timeline?groupId=1']}>
                <TimelinePage />
            </MemoryRouter>,
        );

        await screen.findByText('다른 사람이 쓴 글');

        expect(screen.getByTitle('게시글 수정')).toBeInTheDocument();
        expect(screen.getByTitle('게시글 삭제')).toBeInTheDocument();
    });
});
