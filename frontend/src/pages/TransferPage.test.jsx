import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TransferPage from './TransferPage';
import { getMyAccounts, transferAccount } from '../api/accounts';
import { completeSettlementPayment } from '../api/fees';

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

function renderTransferPage(state = {}) {
    return render(
        <MemoryRouter initialEntries={[{ pathname: '/transfer', state }]}>
            <Routes>
                <Route path="/transfer" element={<TransferPage />} />
            </Routes>
        </MemoryRouter>,
    );
}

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
        completeSettlementPayment.mockResolvedValue({});
        vi.spyOn(window, 'alert').mockImplementation(() => {});
    });

    afterEach(() => {
        window.alert.mockRestore();
    });

    it('일반 이체에서 입력한 계좌번호와 금액으로 이체를 요청한다', async () => {
        const user = userEvent.setup();

        renderTransferPage();

        await waitFor(() => {
            expect(getMyAccounts).toHaveBeenCalled();
        });

        const [depositInput, amountInput] = screen.getAllByRole('textbox');

        await user.type(depositInput, '111122223333');
        await user.type(amountInput, '10000');
        await user.click(screen.getByRole('button', { name: /10,000/ }));

        await waitFor(() => {
            expect(transferAccount).toHaveBeenCalledWith('1', {
                depositBankCode: '001',
                depositAccountNo: '111122223333',
                transactionBalance: 10000,
                withdrawalAccountNo: '123456789012',
            });
        });

        expect(window.alert).toHaveBeenCalled();
        expect(navigateMock).toHaveBeenCalledWith('/profile/history');
    });

    it('가맹점 결제에서는 모임 통장을 자동 선택하고 완료 화면으로 전환한다', async () => {
        const user = userEvent.setup();

        getMyAccounts.mockResolvedValueOnce([
            {
                accountId: 1,
                accountNo: '123456789012',
                bankName: '신한은행',
                accountType: 'PERSONAL',
                accountBalance: 500000,
            },
            {
                accountId: 2,
                accountNo: '999988887777',
                bankName: 'SSAFY은행',
                accountType: 'MEETING',
                accountBalance: 300000,
                meetingName: '여행 모임',
            },
        ]);

        renderTransferPage({
            meetingId: 99,
            meetingTitle: '여행 모임',
            meetingAccountNo: '999988887777',
            merchantPayment: {
                merchantKey: 'cgv',
                merchantName: 'CGV',
                categoryName: '문화',
                bankName: 'SSAFY은행',
                depositBankCode: '001',
                depositAccountNo: '0019119232780315',
                productId: 'cgv-2d-1',
                productName: '2D 일반 1인',
                amount: 15000,
            },
        });

        await waitFor(() => {
            expect(getMyAccounts).toHaveBeenCalled();
        });

        await user.click(screen.getByRole('button', { name: /15,000/ }));

        await waitFor(() => {
            expect(transferAccount).toHaveBeenCalledWith('2', {
                depositBankCode: '001',
                depositAccountNo: '0019119232780315',
                transactionBalance: 15000,
                withdrawalAccountNo: '999988887777',
                transactionSummary: '2D 일반 1인',
                merchantName: 'CGV',
                categoryName: '문화',
            });
        });

        await waitFor(() => {
            expect(screen.queryByRole('button', { name: /15,000/ })).not.toBeInTheDocument();
        });

        expect(window.alert).not.toHaveBeenCalled();
    });

    it('정산 이체 화면에서는 전달받은 값을 수정할 수 없고 내 계좌를 출금 계좌로 고정한다', async () => {
        const user = userEvent.setup();

        getMyAccounts.mockResolvedValueOnce([
            {
                accountId: 1,
                accountNo: '999988887777',
                bankName: 'SSAFY은행',
                accountType: 'MEETING',
                accountBalance: 500000,
                meetingName: '테스트 모임',
            },
            {
                accountId: 2,
                accountNo: '222233334444',
                bankName: 'SSAFY은행',
                accountType: 'PERSONAL',
                accountBalance: 300000,
            },
        ]);

        renderTransferPage({
            meetingId: 7,
            meetingTitle: '테스트 모임',
            meetingAccountNo: '999988887777',
            settlementInfo: {
                feeEventId: 15,
                memberId: 99,
                amount: 20000,
            },
        });

        await waitFor(() => {
            expect(getMyAccounts).toHaveBeenCalled();
        });

        const accountSelect = screen.getByRole('combobox');
        const [depositInput, amountInput] = screen.getAllByRole('textbox');

        expect(accountSelect).toBeDisabled();
        expect(accountSelect).toHaveValue('2');
        expect(depositInput).toHaveAttribute('readonly');
        expect(amountInput).toHaveAttribute('readonly');
        expect(document.querySelector('.quick-amount-btns')).toBeNull();

        await user.type(depositInput, '111122223333');
        await user.type(amountInput, '30000');

        expect(depositInput).toHaveValue('999988887777');
        expect(amountInput).toHaveValue('20,000');

        await user.click(screen.getByRole('button', { name: /20,000/ }));

        await waitFor(() => {
            expect(completeSettlementPayment).toHaveBeenCalledWith(7, 15, 99, {
                withdrawalAccountNo: '222233334444',
            });
        });

        expect(transferAccount).not.toHaveBeenCalled();
    });
});
