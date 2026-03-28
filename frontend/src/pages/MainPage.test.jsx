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

    it('모임 목록을 카드로 렌더링한다', async () => {
        getMeetings.mockResolvedValueOnce([
            {
                meetingId: 1,
                title: '여행 준비 모임',
                balance: 250000,
                role: 'OWNER',
                members: [{ userId: 1, userName: '김싸피', profileImg: '' }],
                remainingMemberCount: 0,
            },
            {
                meetingId: 2,
                title: '주말 농구 모임',
                balance: 70000,
                role: 'MEMBER',
                members: [],
                remainingMemberCount: 3,
            },
        ]);

        render(
            <MemoryRouter>
                <MainPage />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByText('여행 준비 모임')).toBeInTheDocument();
            expect(screen.getByText('주말 농구 모임')).toBeInTheDocument();
        });

        expect(screen.getByRole('heading', { name: /테스트/ })).toBeInTheDocument();
    });

    it('홈 카드에서는 멤버 프로필을 최대 10개까지 보여주고 이후 인원만 +N으로 표시한다', async () => {
        getMeetings.mockResolvedValueOnce([
            {
                meetingId: 1,
                title: '여행 준비 모임',
                balance: 120000,
                role: 'OWNER',
                members: Array.from({ length: 10 }, (_, index) => ({
                    userId: index + 1,
                    userName: `멤버${index + 1}`,
                    profileImg: '',
                })),
                remainingMemberCount: 2,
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

        expect(screen.getByText('+2')).toBeInTheDocument();
        expect(container.querySelectorAll('.avatar-group .avatar').length).toBe(11);
    });
});
