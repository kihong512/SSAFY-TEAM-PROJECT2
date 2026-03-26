import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TransferPage from './TransferPage';
import { getMyAccounts, transferAccount } from '../api/accounts';

const { navigateMock } = vi.hoisted(() => ({
    navigateMock: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => navigateMock,
    };
});

vi.mock('../api/accounts', () => ({
    confirmAccountVerification: vi.fn(),
    getMyAccounts: vi.fn(),
    sendAccountVerification: vi.fn(),
    transferAccount: vi.fn(),
}));

vi.mock('../api/fees', () => ({
    completeSettlementPayment: vi.fn(),
}));

vi.mock('../api/meetings', () => ({
    getMeetingDetail: vi.fn(),
}));

vi.mock('../components/ui/NotificationDropdown', () => ({
    default: () => <div>알림</div>,
}));

vi.mock('../components/ui/GroupContextMenu', () => ({
    default: () => <div>메뉴</div>,
}));

describe('TransferPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getMyAccounts.mockResolvedValue([
            {
                accountId: 1,
                accountNo: '123456789012',
                bankName: '신한은행',
                accountType: 'PERSONAL',
                accountBalance: 500000,
            },
        ]);
        transferAccount.mockResolvedValue({});
        vi.spyOn(window, 'alert').mockImplementation(() => {});
    });

    afterEach(() => {
        window.alert.mockRestore();
    });

    it('은행 선택 없이 한국은행 코드로 이체를 요청한다', async () => {
        const user = userEvent.setup();

        render(
            <MemoryRouter initialEntries={[{ pathname: '/transfer', state: {} }]}>
                <Routes>
                    <Route path="/transfer" element={<TransferPage />} />
                </Routes>
            </MemoryRouter>,
        );

        expect(screen.queryByText('은행 선택')).not.toBeInTheDocument();

        await waitFor(() => {
            expect(getMyAccounts).toHaveBeenCalled();
        });

        await user.type(screen.getByPlaceholderText('계좌번호를 입력해주세요'), '111122223333');
        await user.type(screen.getByPlaceholderText('0'), '10000');
        await user.click(screen.getByRole('button', { name: /원 이체하기$/ }));

        await waitFor(() => {
            expect(transferAccount).toHaveBeenCalledWith('1', {
                depositBankCode: '001',
                depositAccountNo: '111122223333',
                transactionBalance: 10000,
                withdrawalAccountNo: '123456789012',
            });
        });
        expect(navigateMock).toHaveBeenCalledWith('/profile/history');
    });
});
