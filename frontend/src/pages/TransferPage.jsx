import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import {
    confirmAccountVerification,
    getMyAccounts,
    sendAccountVerification,
    transferAccount,
} from '../api/accounts';
import { BANK_OPTIONS } from '../lib/banks';
import { formatMoney } from '../lib/formatters';

const ACCOUNT_VERIFICATION_AUTH_TEXT = 'SSAFY';
const emptyAccounts = [];

const TransferPage = () => {
    const navigate = useNavigate();
    const [accounts, setAccounts] = useState(emptyAccounts);
    const [selectedAccountId, setSelectedAccountId] = useState('');
    const [depositBankCode, setDepositBankCode] = useState(BANK_OPTIONS[0]?.code ?? '');
    const [depositAccountNo, setDepositAccountNo] = useState('');
    const [amount, setAmount] = useState('');
    const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [verification, setVerification] = useState({
        needed: false,
        isSending: false,
        isConfirming: false,
        authCode: '',
        pendingPayload: null,
        notice: '',
    });

    useEffect(() => {
        let isMounted = true;

        async function loadAccounts() {
            setIsLoadingAccounts(true);
            setErrorMessage('');

            try {
                const response = await getMyAccounts();
                const nextAccounts = Array.isArray(response) ? response : emptyAccounts;

                if (isMounted) {
                    setAccounts(nextAccounts);
                    setSelectedAccountId((prev) => prev || String(nextAccounts[0]?.accountId ?? ''));
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '계좌 정보를 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoadingAccounts(false);
                }
            }
        }

        loadAccounts();

        return () => {
            isMounted = false;
        };
    }, []);

    const selectedAccount = accounts.find((account) => String(account.accountId) === selectedAccountId) ?? null;
    const numericAmount = Number(amount || 0);
    const remainingBalance = Number(selectedAccount?.accountBalance || 0) - numericAmount;
    const isBalanceNegative = remainingBalance < 0;

    const quickAmounts = useMemo(() => [10000, 50000, 100000], []);

    useEffect(() => {
        setVerification({
            needed: false,
            isSending: false,
            isConfirming: false,
            authCode: '',
            pendingPayload: null,
            notice: '',
        });
    }, [selectedAccountId]);

    const buildTransferPayload = () => ({
        depositBankCode,
        depositAccountNo,
        transactionBalance: numericAmount,
        withdrawalAccountNo: selectedAccount?.accountNo || '',
    });

    const startVerificationFlow = async (payload) => {
        setVerification({
            needed: true,
            isSending: true,
            isConfirming: false,
            authCode: '',
            pendingPayload: payload,
            notice: '',
        });

        try {
            await sendAccountVerification(selectedAccountId);
            setVerification((prev) => ({
                ...prev,
                isSending: false,
                notice: '인증 코드가 발송되었습니다. 계좌 입출금 내역에서 코드를 확인해 입력해 주세요.',
            }));
        } catch (error) {
            setVerification((prev) => ({
                ...prev,
                isSending: false,
            }));
            setErrorMessage(error.message || '1원 인증을 시작하지 못했습니다.');
        }
    };

    const submitTransfer = async (payload) => {
        setIsSubmitting(true);
        setErrorMessage('');
        setSuccessMessage('');

        try {
            await transferAccount(selectedAccountId, payload);
            setSuccessMessage('이체가 완료되었습니다.');
            navigate('/profile/history');
        } catch (error) {
            if (error.data?.error?.code === 'ACCOUNT_003') {
                await startVerificationFlow(payload);
                return;
            }

            setErrorMessage(error.message || '이체하지 못했습니다.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!selectedAccount || !depositAccountNo || !numericAmount || isBalanceNegative) {
            return;
        }

        await submitTransfer(buildTransferPayload());
    };

    const handleConfirmVerification = async () => {
        if (!verification.authCode.trim() || !verification.pendingPayload) {
            return;
        }

        setVerification((prev) => ({
            ...prev,
            isConfirming: true,
        }));
        setErrorMessage('');

        try {
            await confirmAccountVerification(selectedAccountId, {
                authCode: verification.authCode.trim(),
                authText: ACCOUNT_VERIFICATION_AUTH_TEXT,
            });

            await transferAccount(selectedAccountId, verification.pendingPayload);
            setSuccessMessage('1원 인증 후 이체가 완료되었습니다.');
            navigate('/profile/history');
        } catch (error) {
            setErrorMessage(error.message || '계좌 인증 또는 이체에 실패했습니다.');
        } finally {
            setVerification((prev) => ({
                ...prev,
                isConfirming: false,
            }));
        }
    };

    const isSubmitDisabled =
        isLoadingAccounts
        || isSubmitting
        || !selectedAccount
        || !depositBankCode
        || !depositAccountNo
        || !numericAmount
        || isBalanceNegative;

    return (
        <PageShell title="이체하기" backTo="/profile">
            <div className="integration-stack">
                {errorMessage && <div className="integration-error">{errorMessage}</div>}
                {successMessage && <div className="integration-note">{successMessage}</div>}

                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div>
                            <h2 className="integration-card__title">출금 계좌</h2>
                            <p className="integration-card__description">
                                선택한 계좌에서 지정한 계좌로 바로 송금합니다.
                            </p>
                        </div>
                    </div>

                    {isLoadingAccounts && <div className="integration-note">계좌 정보를 불러오는 중입니다.</div>}

                    {!isLoadingAccounts && accounts.length === 0 && (
                        <div className="integration-empty">이체 가능한 계좌가 없습니다.</div>
                    )}

                    {!isLoadingAccounts && accounts.length > 0 && (
                        <>
                            <div className="integration-field">
                                <label htmlFor="sourceAccount">출금 계좌</label>
                                <select
                                    id="sourceAccount"
                                    value={selectedAccountId}
                                    onChange={(event) => setSelectedAccountId(event.target.value)}
                                >
                                    {accounts.map((account) => (
                                        <option key={account.accountId} value={account.accountId}>
                                            {`${account.bankName} ${account.accountNo}`}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {selectedAccount && (
                                <div className="integration-stats">
                                    <div className="integration-stat">
                                        <span className="integration-stat__label">계좌명</span>
                                        <strong className="integration-stat__value">{selectedAccount.accountName}</strong>
                                    </div>
                                    <div className="integration-stat">
                                        <span className="integration-stat__label">현재 잔액</span>
                                        <strong className="integration-stat__value">
                                            {formatMoney(selectedAccount.accountBalance)}
                                        </strong>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </Card>

                <Card className="integration-card">
                    <form className="integration-form" onSubmit={handleSubmit}>
                        <div className="integration-form__row">
                            <div className="integration-field">
                                <label htmlFor="depositBankCode">받는 은행</label>
                                <select
                                    id="depositBankCode"
                                    value={depositBankCode}
                                    onChange={(event) => setDepositBankCode(event.target.value)}
                                >
                                    {BANK_OPTIONS.map((bank) => (
                                        <option key={bank.code} value={bank.code}>
                                            {bank.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="integration-field">
                                <label htmlFor="depositAccountNo">받는 계좌번호</label>
                                <input
                                    id="depositAccountNo"
                                    value={depositAccountNo}
                                    onChange={(event) => setDepositAccountNo(event.target.value.replace(/[^0-9]/g, ''))}
                                    placeholder="숫자만 입력"
                                />
                            </div>
                        </div>

                        <div className="integration-field">
                            <label htmlFor="amount">보낼 금액</label>
                            <input
                                id="amount"
                                type="number"
                                min="0"
                                value={amount}
                                onChange={(event) => setAmount(event.target.value.replace(/[^0-9]/g, ''))}
                                placeholder="예: 30000"
                            />
                            <div className="integration-actions">
                                {quickAmounts.map((quickAmount) => (
                                    <Button
                                        key={quickAmount}
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setAmount(String(numericAmount + quickAmount))}
                                    >
                                        +{formatMoney(quickAmount)}
                                    </Button>
                                ))}
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setAmount(String(selectedAccount?.accountBalance || 0))}
                                >
                                    전액
                                </Button>
                            </div>
                        </div>

                        {selectedAccount && amount && (
                            <div className={isBalanceNegative ? 'integration-error' : 'integration-note'}>
                                이체 후 잔액 {formatMoney(remainingBalance)}
                            </div>
                        )}

                        <div className="integration-actions">
                            <Button type="submit" disabled={isSubmitDisabled}>
                                {isSubmitting ? '이체 중...' : '이체 실행'}
                            </Button>
                        </div>
                    </form>
                </Card>

                {verification.needed && (
                    <Card className="integration-card">
                        <div className="integration-card__header">
                            <div>
                                <h2 className="integration-card__title">1원 인증</h2>
                                <p className="integration-card__description">
                                    계좌 인증이 필요한 상태입니다. 먼저 인증 코드를 확인해 입력해 주세요.
                                </p>
                            </div>
                        </div>

                        {verification.notice && <div className="integration-note">{verification.notice}</div>}

                        <div className="integration-field">
                            <label htmlFor="authCode">인증 코드</label>
                            <input
                                id="authCode"
                                value={verification.authCode}
                                onChange={(event) =>
                                    setVerification((prev) => ({
                                        ...prev,
                                        authCode: event.target.value.replace(/[^0-9]/g, ''),
                                    }))
                                }
                                placeholder="입출금 내역의 인증 코드"
                            />
                            <span className="integration-field__helper">
                                확인 요청에는 인증 문구 `SSAFY`를 함께 사용합니다.
                            </span>
                        </div>

                        <div className="integration-actions">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => startVerificationFlow(verification.pendingPayload)}
                                disabled={verification.isSending}
                            >
                                {verification.isSending ? '코드 재발송 중...' : '코드 다시 받기'}
                            </Button>
                            <Button
                                type="button"
                                onClick={handleConfirmVerification}
                                disabled={verification.isConfirming || !verification.authCode.trim()}
                            >
                                {verification.isConfirming ? '인증 확인 중...' : '인증 후 이체 재시도'}
                            </Button>
                        </div>
                    </Card>
                )}
            </div>
        </PageShell>
    );
};

export default TransferPage;
