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

describe('GroupContextMenu', () => {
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

    it('그룹을 명시하지 않은 화면에서는 이전 모임 정보가 있어도 모임 액션을 자동으로 보여주지 않는다', async () => {
        const user = userEvent.setup();
        window.localStorage.setItem('lastVisitedGroupId', '101');

        renderMenu(<GroupContextMenu />);

        await user.click(screen.getByRole('button', { name: '메뉴' }));

        await waitFor(() => {
            expect(screen.queryByText('모임 탈퇴')).not.toBeInTheDocument();
        });

        expect(getMeetingDetail).not.toHaveBeenCalled();
    });

    it('모임이 없는 상태에서는 상점 결제 메뉴를 보여주지 않는다', async () => {
        const user = userEvent.setup();

        renderMenu(<GroupContextMenu groupId="none" />);

        await user.click(screen.getByRole('button', { name: '메뉴' }));

        expect(screen.queryByText('상점 결제 (임시)')).not.toBeInTheDocument();
        expect(getMeetingDetail).not.toHaveBeenCalled();
    });

    it('모임장에게만 상점 결제 메뉴를 보여준다', async () => {
        const user = userEvent.setup();

        renderMenu(<GroupContextMenu groupId="303" groupName="정산 모임" />);

        await user.click(screen.getByRole('button', { name: '메뉴' }));

        await waitFor(() => {
            expect(screen.getByText('상점 결제 (임시)')).toBeInTheDocument();
        });

        expect(getMeetingDetail).toHaveBeenCalledWith('303');
    });

    it('대시보드에서 권한과 계좌가 이미 있으면 새로고침 후에도 상점 결제 메뉴를 바로 보여준다', async () => {
        const user = userEvent.setup();

        renderMenu(
            <GroupContextMenu
                groupId="303"
                groupName="정산 모임"
                groupRole="OWNER"
                meetingAccountNo="12345678901234"
                inviteCode="INVITE"
            />,
        );

        await user.click(screen.getByRole('button', { name: '메뉴' }));

        expect(screen.getByText('상점 결제 (임시)')).toBeInTheDocument();
        expect(getMeetingDetail).not.toHaveBeenCalled();
    });

    it('일반 멤버에게는 상점 결제 메뉴를 숨긴다', async () => {
        const user = userEvent.setup();
        getMeetingDetail.mockResolvedValueOnce({
            title: '일반 모임',
            inviteCode: 'INVITE',
            accountNo: '12345678901234',
            members: [
                { meetingMemberId: 1, userId: 7, userName: '테스트 사용자', profileImg: '', role: 'MEMBER' },
            ],
        });

        renderMenu(<GroupContextMenu groupId="404" groupName="일반 모임" />);

        await user.click(screen.getByRole('button', { name: '메뉴' }));

        await waitFor(() => {
            expect(screen.queryByText('상점 결제 (임시)')).not.toBeInTheDocument();
        });
    });
});
