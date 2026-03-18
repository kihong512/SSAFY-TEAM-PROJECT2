import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import GroupDetailPage from './GroupDetailPage';
import { getMeetingDashboard } from '../api/dashboard';
import { getMeetingDetail, getMeetingMembers } from '../api/meetings';

vi.mock('../api/dashboard', () => ({
    getMeetingDashboard: vi.fn(),
}));

vi.mock('../api/meetings', () => ({
    getMeetingDetail: vi.fn(),
    getMeetingMembers: vi.fn(),
}));

vi.mock('../components/ui/NotificationDropdown', () => ({
    default: () => <div>알림</div>,
}));

vi.mock('../components/ui/GroupContextMenu', () => ({
    default: () => <div>메뉴</div>,
}));

describe('GroupDetailPage', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('모임 상세와 대시보드 데이터를 화면에 매핑한다', async () => {
        getMeetingDetail.mockResolvedValueOnce({
            meetingId: 7,
            title: '백엔드 연동 모임',
            inviteCode: 'JOIN777',
            members: [],
        });

        getMeetingMembers.mockResolvedValueOnce([
            { meetingMemberId: 11, userId: 1, userName: '김싸피', profileImg: '', role: 'OWNER' },
            { meetingMemberId: 12, userId: 2, userName: '이싸피', profileImg: '', role: 'MEMBER' },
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
                    { userId: 1, userName: '김싸피', profileImg: '', status: 'COMPLETED' },
                    { userId: 2, userName: '이싸피', profileImg: '', status: 'PENDING' },
                ],
            },
        });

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

        expect(screen.getAllByText('김싸피').length).toBeGreaterThan(0);
        expect(screen.getAllByText('이싸피').length).toBeGreaterThan(0);
        expect(screen.getByText('회비 상태 요약')).toBeInTheDocument();
        expect(screen.getByText('초대 코드 JOIN777로 멤버를 초대할 수 있습니다.')).toBeInTheDocument();
    });
});
