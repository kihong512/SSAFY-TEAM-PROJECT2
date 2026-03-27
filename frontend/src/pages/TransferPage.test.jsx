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
        vi.spyOn(window, 'alert').mockImplementation(() => {});
    });

    afterEach(() => {
        window.alert.mockRestore();
    });

    it('일반 송금에서는 입력한 계좌번호와 금액으로 이체를 요청한다', async () => {
        const user = userEvent.setup();

        renderTransferPage();

        await waitFor(() => {
            expect(getMyAccounts).toHaveBeenCalled();
        });

        await user.type(screen.getByPlaceholderText('계좌번호를 입력해 주세요'), '111122223333');
        await user.type(screen.getByPlaceholderText('0'), '10000');
        await user.click(screen.getByRole('button', { name: /10,000원 이체하기/ }));

        await waitFor(() => {
            expect(transferAccount).toHaveBeenCalledWith('1', {
                depositBankCode: '001',
                depositAccountNo: '111122223333',
                transactionBalance: 10000,
                withdrawalAccountNo: '123456789012',
            });
        });

        expect(window.alert).toHaveBeenCalledWith('10,000원 송금을 완료했습니다.');
        expect(navigateMock).toHaveBeenCalledWith('/profile/history');
    });

    it('merchant 모드에서는 모임 공용 계좌를 자동 선택하고 결제 완료 화면을 보여준다', async () => {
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
                meetingName: '봄 모임',
            },
        ]);

        renderTransferPage({
            meetingId: 99,
            meetingTitle: '봄 모임',
            meetingAccountNo: '999988887777',
            merchantPayment: {
                merchantKey: 'cgv',
                merchantName: 'CGV',
                categoryName: '관광',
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

        expect(screen.getByText('상점 결제 (임시)')).toBeInTheDocument();
        expect(screen.getAllByText('2D 일반 1인').length).toBeGreaterThan(0);

        await user.click(screen.getByRole('button', { name: /15,000원 결제하기/ }));

        await waitFor(() => {
            expect(transferAccount).toHaveBeenCalledWith('2', {
                depositBankCode: '001',
                depositAccountNo: '0019119232780315',
                transactionBalance: 15000,
                withdrawalAccountNo: '999988887777',
                transactionSummary: '2D 일반 1인',
                merchantName: 'CGV',
                categoryName: '관광',
            });
        });

        await waitFor(() => {
            expect(screen.getByText('결제가 완료되었습니다')).toBeInTheDocument();
        });

        expect(screen.getByRole('button', { name: '지출내역 보기' })).toBeInTheDocument();
        expect(window.alert).not.toHaveBeenCalled();
    });
});
