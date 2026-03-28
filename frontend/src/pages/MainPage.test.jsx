import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MainPage from './MainPage';
import { getMeetings } from '../api/meetings';

vi.mock('../api/meetings', () => ({
    getMeetings: vi.fn(),
}));

vi.mock('../auth/useAuth', () => ({
    useAuth: () => ({
        user: { name: '테스트' },
    }),
}));

vi.mock('../components/ui/NotificationDropdown', () => ({
    default: () => <div>알림</div>,
}));

vi.mock('../components/ui/GroupContextMenu', () => ({
    default: () => <div>메뉴</div>,
}));

vi.mock('../components/ui/MeetingCardMenu', () => ({
    default: () => <button type="button">모임 메뉴</button>,
}));

describe('MainPage', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('홈 화면에서 모임 목록을 최근 거래순으로 10명 미리보기 기준 요청한다', async () => {
        getMeetings.mockResolvedValueOnce([
            {
                meetingId: 1,
                title: '여행 준비 모임',
                balance: 250000,
                role: 'OWNER',
                members: [{ userId: 1, userName: '김싸피', profileImg: '' }],
                remainingMemberCount: 0,
            },
        ]);

        render(
            <MemoryRouter>
                <MainPage />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByText('여행 준비 모임')).toBeInTheDocument();
        });

        expect(getMeetings).toHaveBeenCalledWith(10, 'latestTransaction');
        expect(screen.getByRole('heading', { name: /테스트/ })).toBeInTheDocument();
    });

    it('6명 프로필이 내려오면 홈 카드에서 6명을 모두 보여준다', async () => {
        getMeetings.mockResolvedValueOnce([
            {
                meetingId: 1,
                title: '여행 준비 모임',
                balance: 120000,
                role: 'OWNER',
                members: Array.from({ length: 6 }, (_, index) => ({
                    userId: index + 1,
                    userName: `멤버${index + 1}`,
                    profileImg: '',
                })),
                remainingMemberCount: 0,
            },
        ]);

        const { container } = render(
            <MemoryRouter>
                <MainPage />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByText('여행 준비 모임')).toBeInTheDocument();
        });

        expect(container.querySelectorAll('.avatar-group .avatar').length).toBe(6);
        expect(screen.queryByText(/\+\d+/)).not.toBeInTheDocument();
    });
});
