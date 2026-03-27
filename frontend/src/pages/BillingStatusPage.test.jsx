import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BillingStatusPage from './BillingStatusPage';
import { getMeetingDashboard } from '../api/dashboard';
import { getMeetingFees } from '../api/fees';
import { useMeetingQueryParam } from '../hooks/useMeetingQueryParam';
import { useAuth } from '../auth/useAuth';

vi.mock('../api/dashboard', () => ({
    getMeetingDashboard: vi.fn(),
}));

vi.mock('../api/fees', () => ({
    getMeetingFees: vi.fn(),
}));

vi.mock('../hooks/useMeetingQueryParam', () => ({
    useMeetingQueryParam: vi.fn(),
}));

vi.mock('../auth/useAuth', () => ({
    useAuth: vi.fn(),
}));

vi.mock('../components/ui/NotificationDropdown', () => ({
    default: () => <div>알림</div>,
}));

vi.mock('../components/ui/GroupContextMenu', () => ({
    default: () => <div>메뉴</div>,
}));

describe('BillingStatusPage', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('구제 멤버를 대상 인원에 포함하고 상태를 구제로 표시한다', async () => {
        useAuth.mockReturnValue({
            user: { userId: 99, name: '테스터' },
        });

        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 7, title: '주말 여행 모임' }],
            selectedMeeting: { meetingId: 7, title: '주말 여행 모임' },
            selectedMeetingId: 7,
            setSelectedMeetingId: vi.fn(),
            isLoading: false,
            errorMessage: '',
        });

        getMeetingDashboard.mockResolvedValueOnce({
            meetingSummary: {
                title: '주말 여행 모임',
                accountNo: '1234567890',
            },
        });

        getMeetingFees.mockResolvedValueOnce([
            {
                feeEventId: 501,
                feeEventTitle: '랜덤 구제 (2026. 3. 27.)',
                feeEventType: 'RESCUE',
                feeEventDueDate: '2026-03-31',
                feeEventCreatedAt: '2026-03-27T12:00:00',
                memberId: 1,
                userId: 1,
                userName: '김하나',
                amount: 10000,
                status: 'COMPLETED',
            },
            {
                feeEventId: 501,
                feeEventTitle: '랜덤 구제 (2026. 3. 27.)',
                feeEventType: 'RESCUE',
                feeEventDueDate: '2026-03-31',
                feeEventCreatedAt: '2026-03-27T12:00:00',
                memberId: 2,
                userId: 2,
                userName: '이둘',
                amount: 10000,
                status: 'PENDING',
            },
            {
                feeEventId: 501,
                feeEventTitle: '랜덤 구제 (2026. 3. 27.)',
                feeEventType: 'RESCUE',
                feeEventDueDate: '2026-03-31',
                feeEventCreatedAt: '2026-03-27T12:00:00',
                memberId: 3,
                userId: 3,
                userName: '박셋',
                amount: 10000,
                status: 'PENDING',
            },
            {
                feeEventId: 501,
                feeEventTitle: '랜덤 구제 (2026. 3. 27.)',
                feeEventType: 'RESCUE',
                feeEventDueDate: '2026-03-31',
                feeEventCreatedAt: '2026-03-27T12:00:00',
                memberId: 4,
                userId: 4,
                userName: '최넷',
                amount: 10000,
                status: 'PENDING',
            },
            {
                feeEventId: 501,
                feeEventTitle: '랜덤 구제 (2026. 3. 27.)',
                feeEventType: 'RESCUE',
                feeEventDueDate: '2026-03-31',
                feeEventCreatedAt: '2026-03-27T12:00:00',
                memberId: 5,
                userId: 5,
                userName: '정구제',
                amount: 0,
                status: 'RESCUED',
            },
        ]);

        render(
            <MemoryRouter initialEntries={['/billing']}>
                <Routes>
                    <Route path="/billing" element={<BillingStatusPage />} />
                </Routes>
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByText('총 1개 항목 · 납부 1/5명 · 구제 1명')).toBeInTheDocument();
        });

        expect(screen.getByText('대상 인원')).toBeInTheDocument();
        expect(screen.getAllByText('5명').length).toBeGreaterThan(0);

        fireEvent.click(screen.getByRole('button', { name: '납부 현황 열기 · 5명' }));

        expect(screen.getByText('정구제')).toBeInTheDocument();
        expect(screen.getByText('구제')).toBeInTheDocument();
    });
});
