import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GroupContextMenu from './GroupContextMenu';
import { getMeetingDetail } from '../../api/meetings';

vi.mock('../../api/meetings', () => ({
    getMeetingDetail: vi.fn(),
}));

vi.mock('../../auth/useAuth', () => ({
    useAuth: () => ({
        logout: vi.fn(),
        user: {
            userId: 7,
            name: '테스트 사용자',
        },
    }),
}));

function renderMenu(ui) {
    return render(
        <MemoryRouter>
            {ui}
        </MemoryRouter>,
    );
}

describe('GroupContextMenu merchant flyout', () => {
    beforeEach(() => {
        getMeetingDetail.mockResolvedValue({
            title: '테스트 모임',
            inviteCode: 'INVITE',
            accountNo: '12345678901234',
            members: [
                { meetingMemberId: 1, userId: 7, userName: '테스트 사용자', profileImg: '', role: 'OWNER' },
            ],
        });
    });

    afterEach(() => {
        window.localStorage.clear();
        vi.clearAllMocks();
    });

    it('상점 결제 메뉴를 클릭하면 상점 목록이 열린다', async () => {
        const user = userEvent.setup();

        renderMenu(<GroupContextMenu groupId="303" groupName="정산 모임" />);

        await user.click(screen.getByRole('button', { name: '메뉴' }));

        const merchantTrigger = await screen.findByText('상점 결제 (임시)');
        await user.click(merchantTrigger);

        await waitFor(() => {
            expect(screen.getByRole('button', { name: 'CGV' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: '카페' })).toBeInTheDocument();
        });
    });
});
