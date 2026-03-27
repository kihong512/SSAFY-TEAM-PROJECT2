import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import GroupDetailPage from './GroupDetailPage';
import { getMeetingDashboard } from '../api/dashboard';
import { getMeetingDetail, getMeetingMembers, getMeetings } from '../api/meetings';
import { getTimelinePosts } from '../api/timeline';
import { loadKakaoMapsSdk } from '../lib/kakaoMaps';
import { getMeetingTransactions } from '../api/accounts';
import { useAuth } from '../auth/useAuth';

vi.mock('../api/dashboard', () => ({
    getMeetingDashboard: vi.fn(),
}));

vi.mock('../api/meetings', () => ({
    getMeetingDetail: vi.fn(),
    getMeetingMembers: vi.fn(),
    getMeetings: vi.fn(),
}));

vi.mock('../api/timeline', () => ({
    getTimelinePosts: vi.fn(),
}));

vi.mock('../lib/kakaoMaps', () => ({
    loadKakaoMapsSdk: vi.fn(),
}));

vi.mock('../auth/useAuth', () => ({
    useAuth: vi.fn(),
}));

vi.mock('../api/accounts', () => ({
    getMeetingTransactions: vi.fn(),
}));

vi.mock('../components/ui/NotificationDropdown', () => ({
    default: () => <div>알림</div>,
}));

vi.mock('../components/ui/GroupContextMenu', () => ({
    default: ({ inviteCode }) => <div>{inviteCode ? `초대 코드 ${inviteCode}` : '메뉴'}</div>,
}));

function createMockKakao() {
    const mapInstance = {
        setDraggable: vi.fn(),
        setZoomable: vi.fn(),
        setKeyboardShortcuts: vi.fn(),
        relayout: vi.fn(),
        setCenter: vi.fn(),
        setLevel: vi.fn(),
        setBounds: vi.fn(),
        getLevel: vi.fn(() => 5),
        getProjection: vi.fn(() => ({
            containerPointFromCoords: (latlng) => ({
                x: latlng.lng * 100,
                y: latlng.lat * 100,
            }),
        })),
    };

    function LatLng(lat, lng) {
        this.lat = lat;
        this.lng = lng;
    }

    function LatLngBounds() {
        this.extend = vi.fn();
    }

    function CustomOverlay() {
        this.setMap = vi.fn();
    }

    return {
        maps: {
            Map: vi.fn(function MockMap() {
                return mapInstance;
            }),
            LatLng,
            LatLngBounds,
            CustomOverlay,
            event: {
                addListener: vi.fn(),
                removeListener: vi.fn(),
            },
        },
    };
}

describe('GroupDetailPage', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('모임 상세와 대시보드 데이터를 화면에 매핑한다', async () => {
        useAuth.mockReturnValue({
            user: { userId: 1, name: '김커피' },
        });

        getMeetingDetail.mockResolvedValueOnce({
            meetingId: 7,
            title: '백엔드 연동 모임',
            inviteCode: 'JOIN777',
            members: [],
        });

        getMeetingMembers.mockResolvedValueOnce([
            { meetingMemberId: 11, userId: 1, userName: '김커피', profileImg: '', role: 'OWNER' },
            { meetingMemberId: 12, userId: 2, userName: '이디저트', profileImg: '', role: 'MEMBER' },
        ]);

        getMeetings.mockResolvedValueOnce([
            { meetingId: 7, title: '백엔드 연동 모임' },
        ]);

        getMeetingDashboard.mockResolvedValueOnce({
            meetingSummary: {
                meetingName: '백엔드 연동 모임',
                balance: 300000,
                duesAmount: 50000,
            },
            expenses: [
                {
                    merchantName: '성수 카페',
                    categoryName: '식비',
                    amount: 18000,
                    date: '2026-03-18',
                },
            ],
            timelines: [
                {
                    postId: 99,
                    title: '벚꽃 산책',
                    createdAt: '2026-03-18T12:30:00',
                },
            ],
            feeStatus: {
                totalMemberCount: 2,
                paidMemberCount: 1,
                members: [
                    { userId: 1, userName: '김커피', profileImg: '', status: 'COMPLETED' },
                    { userId: 2, userName: '이디저트', profileImg: '', status: 'PENDING' },
                ],
            },
        });

        getTimelinePosts.mockResolvedValueOnce([
            {
                postId: 99,
                title: '벚꽃 산책',
                createdAt: '2026-03-18T12:30:00',
                postDate: '2026-03-18T12:30:00',
                latitude: 37.5665,
                longitude: 126.978,
                roadAddress: '서울특별시 중구 세종대로 110',
                address: '서울특별시 중구 세종대로 110',
                hashtags: ['봄'],
                images: ['/uploads/timeline-99.jpg'],
                comments: [],
            },
        ]);

        getMeetingTransactions.mockResolvedValueOnce([
            {
                transactionDate: '2026-03-18',
                merchantName: '성수 카페',
                categoryName: '식비',
                transactionBalance: 18000,
                transactionType: '2',
            },
        ]);

        loadKakaoMapsSdk.mockResolvedValueOnce(createMockKakao());

        render(
            <MemoryRouter initialEntries={['/groups/7']}>
                <Routes>
                    <Route path="/groups/:id" element={<GroupDetailPage />} />
                </Routes>
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getAllByText('백엔드 연동 모임').length).toBeGreaterThan(0);
            expect(screen.getByText('성수 카페')).toBeInTheDocument();
            expect(screen.getByText('벚꽃 산책')).toBeInTheDocument();
        });

        expect(screen.getAllByText('김커피').length).toBeGreaterThan(0);
        expect(screen.getAllByText('이디저트').length).toBeGreaterThan(0);
        expect(screen.getByText('이번 달 납부 현황')).toBeInTheDocument();
        expect(screen.getAllByText(/초대 코드 JOIN777/).length).toBeGreaterThan(0);
        expect(screen.getByText('지도')).toBeInTheDocument();
    });

    it('회비가 없으면 메인 카드에 회비 안내 문구와 배지를 노출하지 않는다', async () => {
        useAuth.mockReturnValue({
            user: { userId: 1, name: '김커피' },
        });

        getMeetingDetail.mockResolvedValueOnce({
            meetingId: 8,
            title: '회비 없는 모임',
            inviteCode: 'JOIN888',
            members: [],
        });

        getMeetingMembers.mockResolvedValueOnce([
            { meetingMemberId: 21, userId: 1, userName: '김커피', profileImg: '', role: 'OWNER' },
        ]);

        getMeetings.mockResolvedValueOnce([
            { meetingId: 8, title: '회비 없는 모임' },
        ]);

        getMeetingDashboard.mockResolvedValueOnce({
            meetingSummary: {
                meetingName: '회비 없는 모임',
                balance: 120000,
                duesAmount: null,
            },
            expenses: [],
            timelines: [],
            feeStatus: {
                totalMemberCount: 1,
                paidMemberCount: 0,
                members: [
                    { userId: 1, userName: '김커피', profileImg: '', status: 'PENDING' },
                ],
            },
        });

        getTimelinePosts.mockResolvedValueOnce([]);
        getMeetingTransactions.mockResolvedValueOnce([]);
        loadKakaoMapsSdk.mockResolvedValueOnce(createMockKakao());

        const { container } = render(
            <MemoryRouter initialEntries={['/groups/8']}>
                <Routes>
                    <Route path="/groups/:id" element={<GroupDetailPage />} />
                </Routes>
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getAllByText('회비 없는 모임').length).toBeGreaterThan(0);
        });

        const mainCard = container.querySelector('.dashboard-main-card');
        expect(mainCard).not.toBeNull();

        expect(screen.queryByText('회비 납부 0/1명 완료')).not.toBeInTheDocument();
        expect(
            within(mainCard).queryByText('이번 달 회비가 아직 설정되지 않았습니다'),
        ).not.toBeInTheDocument();
    });
});
