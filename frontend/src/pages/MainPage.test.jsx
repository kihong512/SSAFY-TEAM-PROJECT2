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
        user: { name: '테스터' },
    }),
}));

vi.mock('../components/ui/NotificationDropdown', () => ({
    default: () => <div>알림</div>,
}));

vi.mock('../components/ui/GroupContextMenu', () => ({
    default: () => <div>메뉴</div>,
}));

describe('MainPage', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('모임 목록을 불러와 카드로 렌더링한다', async () => {
        getMeetings.mockResolvedValueOnce([
            {
                meetingId: 1,
                title: '봄 소풍 모임',
                balance: 250000,
                role: 'OWNER',
                members: [{ userId: 1, userName: '김싸피', profileImg: '' }],
                remainingMemberCount: 0,
            },
            {
                meetingId: 2,
                title: '주말 농구',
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

        expect(screen.getByText('모임 목록을 불러오는 중입니다.')).toBeInTheDocument();

        await waitFor(() => {
            expect(screen.getByText('봄 소풍 모임')).toBeInTheDocument();
            expect(screen.getByText('주말 농구')).toBeInTheDocument();
        });

        expect(screen.getByRole('heading', { name: /안녕하세요,\s*테스터님/i })).toBeInTheDocument();
        expect(screen.getAllByText(/내 모임/i).length).toBeGreaterThan(0);
    });
});
