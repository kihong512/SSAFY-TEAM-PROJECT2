import React from 'react';
import { render, waitFor } from '@testing-library/react';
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
            role: 'MEMBER',
        });
    });

    afterEach(() => {
        window.localStorage.clear();
        vi.clearAllMocks();
    });

    it('그룹이 명시되지 않은 화면에서는 저장된 최근 모임이 있어도 모임 탈퇴를 보여주지 않는다', async () => {
        const user = userEvent.setup();
        window.localStorage.setItem('lastVisitedGroupId', '101');

        const { container } = renderMenu(<GroupContextMenu />);

        await user.click(container.querySelector('button.context-menu-trigger'));

        await waitFor(() => {
            expect(container.querySelector('[data-menu-action="leave-group"]')).not.toBeInTheDocument();
        });

        expect(getMeetingDetail).not.toHaveBeenCalled();
    });

    it('모임 없음 상태에서는 이전 모임 정보가 남아 있어도 모임 탈퇴를 보여주지 않는다', async () => {
        const user = userEvent.setup();
        window.localStorage.setItem('lastVisitedGroupId', '202');

        const { container } = renderMenu(<GroupContextMenu groupId="none" />);

        await user.click(container.querySelector('button.context-menu-trigger'));

        await waitFor(() => {
            expect(container.querySelector('[data-menu-action="leave-group"]')).not.toBeInTheDocument();
        });

        expect(getMeetingDetail).not.toHaveBeenCalled();
    });

    it('실제 그룹 컨텍스트가 있는 화면에서는 모임 탈퇴를 계속 보여준다', async () => {
        const user = userEvent.setup();

        const { container } = renderMenu(
            <GroupContextMenu groupId="303" groupName="정산 모임" />,
        );

        await user.click(container.querySelector('button.context-menu-trigger'));

        await waitFor(() => {
            expect(container.querySelector('[data-menu-action="leave-group"]')).toBeInTheDocument();
        });

        expect(getMeetingDetail).toHaveBeenCalledWith('303');
    });
});
