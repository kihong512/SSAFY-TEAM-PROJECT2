import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    ArrowRight,
    CheckCircle2,
    ChevronLeft,
    Receipt,
    Search,
    Store,
    Wallet,
} from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import {
    confirmAccountVerification,
    getMyAccounts,
    sendAccountVerification,
    transferAccount,
} from '../api/accounts';
import { completeSettlementPayment } from '../api/fees';
import { getMeetingDetail } from '../api/meetings';
import { findBankByCode } from '../lib/banks';
import { formatMoney, formatNumber } from '../lib/formatters';
import { maskMerchantAccountNo } from '../lib/merchantPayments';
import './TransferPage.css';

const ACCOUNT_VERIFICATION_AUTH_TEXT = 'SSAFY';
const EMPTY_ACCOUNTS = [];
const DEFAULT_DEPOSIT_BANK_CODE = '001';
const DEFAULT_DEPOSIT_BANK = {
    code: DEFAULT_DEPOSIT_BANK_CODE,
    name: 'SSAFY은행',
    shortName: 'SSAFY',
    color: '#013e9a',
};

function toInitialAmount(locationState, settlementInfo, merchantPayment) {
    if (merchantPayment?.amount) {
        return String(merchantPayment.amount);
    }

    if (locationState?.amount) {
        return String(locationState.amount);
    }

    if (settlementInfo?.amount) {
        return String(settlementInfo.amount);
    }

    return '';
}

function formatReceiptDateTime(value) {
    return new Intl.DateTimeFormat('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    }).format(value);
}

function getPreferredPersonalAccount(accounts) {
    return accounts.find((account) => account.accountType === 'PERSONAL') ?? accounts[0] ?? null;
}

function getPreferredWithdrawalAccount(accounts, { isMerchantMode, meetingAccountNo }) {
    if (isMerchantMode && meetingAccountNo) {
        return accounts.find((account) => account.accountNo === meetingAccountNo) ?? null;
    }

    return getPreferredPersonalAccount(accounts);
}

const TransferPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const settlementInfo = location.state?.settlementInfo ?? null;
    const merchantPayment = location.state?.merchantPayment ?? null;
    const meetingId = location.state?.meetingId ?? null;
    const meetingTitle = location.state?.meetingTitle ?? '';
    const returnPath = location.state?.returnPath ?? null;
    const [resolvedMeetingAccountNo, setResolvedMeetingAccountNo] = useState(
        location.state?.meetingAccountNo || location.state?.accountNo || '',
    );
    const [accounts, setAccounts] = useState(EMPTY_ACCOUNTS);
    const [selectedAccountId, setSelectedAccountId] = useState('');
    const [depositAccountNo, setDepositAccountNo] = useState(
        merchantPayment?.depositAccountNo || location.state?.meetingAccountNo || location.state?.accountNo || '',
    );
    const [amount, setAmount] = useState(toInitialAmount(location.state, settlementInfo, merchantPayment));
    const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [completionInfo, setCompletionInfo] = useState(null);
    const [verification, setVerification] = useState({
        needed: false,
        isSending: false,
        isConfirming: false,
        authCode: '',
        pendingPayload: null,
        notice: '',
    });

    const isMerchantMode = Boolean(merchantPayment);
    const isSettlementMode = Boolean(settlementInfo && meetingId && !isMerchantMode);
    const depositBankCode = merchantPayment?.depositBankCode || DEFAULT_DEPOSIT_BANK_CODE;
    const depositBank = findBankByCode(depositBankCode) ?? DEFAULT_DEPOSIT_BANK;
    const selectedAccount = accounts.find((account) => String(account.accountId) === selectedAccountId) ?? null;
    const numericAmount = Number(amount || 0);
    const remainingBalance = Number(selectedAccount?.accountBalance || 0) - numericAmount;
    const isBalanceNegative = remainingBalance < 0;
    const quickAmounts = useMemo(() => [10000, 50000, 100000], []);

    useEffect(() => {
        let isMounted = true;

        async function loadAccounts() {
            setIsLoadingAccounts(true);
            setErrorMessage('');

            try {
                const response = await getMyAccounts();
                const nextAccounts = Array.isArray(response) ? response : EMPTY_ACCOUNTS;

                if (!isMounted) {
                    return;
                }

                setAccounts(nextAccounts);
                const preferredAccount = getPreferredWithdrawalAccount(nextAccounts, {
                    isMerchantMode,
                    meetingAccountNo: resolvedMeetingAccountNo,
                });

                if (!isMerchantMode) {
                    setSelectedAccountId((prev) => prev || String(preferredAccount?.accountId ?? ''));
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

        async function loadMeetingDetailFallback() {
            if (!meetingId || resolvedMeetingAccountNo) {
                return;
            }

            try {
                const detail = await getMeetingDetail(meetingId);

                if (!isMounted) {
                    return;
                }

                if (detail?.accountNo) {
                    setResolvedMeetingAccountNo(detail.accountNo);
                    if (!isMerchantMode) {
                        setDepositAccountNo((current) => current || detail.accountNo);
                    }
                    return;
                }

                if (isMerchantMode) {
                    setErrorMessage('모임 공용 계좌를 확인할 수 없습니다.');
                }
            } catch (error) {
                if (isMounted && isMerchantMode) {
                    setErrorMessage(error.message || '모임 공용 계좌를 확인하지 못했습니다.');
                }
            }
        }

        loadAccounts();
        loadMeetingDetailFallback();

        return () => {
            isMounted = false;
        };
    }, [isMerchantMode, meetingId, resolvedMeetingAccountNo]);

    useEffect(() => {
        if (!isMerchantMode || isLoadingAccounts) {
            return;
        }

        if (!resolvedMeetingAccountNo) {
            setSelectedAccountId('');
            setErrorMessage((prev) => prev || '모임 공용 계좌를 찾을 수 없습니다.');
            return;
        }

        const matchedAccount = accounts.find((account) => account.accountNo === resolvedMeetingAccountNo) ?? null;
        setSelectedAccountId(matchedAccount ? String(matchedAccount.accountId) : '');

        if (!matchedAccount) {
            setErrorMessage('모임 공용 계좌를 찾을 수 없습니다.');
        } else {
            setErrorMessage((prev) => (prev === '모임 공용 계좌를 찾을 수 없습니다.' ? '' : prev));
        }
    }, [accounts, isLoadingAccounts, isMerchantMode, resolvedMeetingAccountNo]);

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

    const recipientName = useMemo(() => {
        if (isMerchantMode) {
            return merchantPayment.merchantName;
        }

        if (isSettlementMode && meetingTitle) {
            return `${meetingTitle} 모임 통장`;
        }

        if (depositAccountNo.length >= 10) {
            return `${depositBank.name} 계좌`;
        }

        return '';
    }, [depositAccountNo, depositBank.name, isMerchantMode, isSettlementMode, meetingTitle, merchantPayment]);

    const headerTitle = isMerchantMode ? '상점 결제' : '이체하기';

    const canSubmit =
        !isLoadingAccounts
        && !isSubmitting
        && Boolean(selectedAccount)
        && Boolean(depositAccountNo)
        && Boolean(numericAmount)
        && !isBalanceNegative;

    const handleAmountChange = (event) => {
        if (isSettlementMode) {
            return;
        }

        setAmount(event.target.value.replace(/[^0-9]/g, ''));
    };

    const addAmount = (value) => {
        if (isSettlementMode) {
            return;
        }

        setAmount((current) => String(Number(current || 0) + value));
    };

    const handleDepositAccountChange = (event) => {
        if (isSettlementMode) {
            return;
        }

        setDepositAccountNo(event.target.value.replace(/[^0-9]/g, ''));
    };

    const buildTransferPayload = () => ({
        depositBankCode,
        depositAccountNo,
        transactionBalance: numericAmount,
        withdrawalAccountNo: selectedAccount?.accountNo || '',
        ...(isMerchantMode
            ? {
                transactionSummary: merchantPayment.productName,
                merchantName: merchantPayment.merchantName,
                categoryName: merchantPayment.categoryName,
            }
            : {}),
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
                notice: '입출금 내역에서 1원 인증 코드를 확인한 뒤 입력해 주세요.',
            }));
        } catch (error) {
            setVerification((prev) => ({ ...prev, isSending: false }));
            setErrorMessage(error.message || '1원 인증을 시작하지 못했습니다.');
        }
    };

    const markMerchantPaymentComplete = () => {
        setCompletionInfo({
            merchantName: merchantPayment.merchantName,
            productName: merchantPayment.productName,
            amount: numericAmount,
            accountNo: depositAccountNo,
            bankName: merchantPayment.bankName || depositBank.name,
            completedAt: new Date(),
        });
    };

    const submitTransfer = async (payload) => {
        setIsSubmitting(true);
        setErrorMessage('');

        try {
            await transferAccount(selectedAccountId, payload);

            if (isMerchantMode) {
                markMerchantPaymentComplete();
                return;
            }

            window.alert(`${numericAmount.toLocaleString('ko-KR')}원 송금을 완료했습니다.`);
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

    const handleTransfer = async () => {
        if (!canSubmit) {
            return;
        }

        if (isSettlementMode) {
            setIsSubmitting(true);
            setErrorMessage('');

            try {
                await completeSettlementPayment(
                    meetingId,
                    settlementInfo.feeEventId,
                    settlementInfo.memberId,
                    {
                        withdrawalAccountNo: selectedAccount?.accountNo || '',
                    },
                );

                window.alert(`${numericAmount.toLocaleString('ko-KR')}원 정산 납부를 완료했습니다.`);
                navigate(-1);
            } catch (error) {
                if (error.data?.error?.code === 'ACCOUNT_003') {
                    await startVerificationFlow({ settlementPayment: true });
                    return;
                }

                setErrorMessage(error.message || '정산 납부에 실패했습니다.');
            } finally {
                setIsSubmitting(false);
            }

            return;
        }

        await submitTransfer(buildTransferPayload());
    };

    const handleConfirmVerification = async () => {
        if (!verification.authCode.trim() || !verification.pendingPayload) {
            return;
        }

        setVerification((prev) => ({ ...prev, isConfirming: true }));
        setErrorMessage('');

        try {
            await confirmAccountVerification(selectedAccountId, {
                authCode: verification.authCode.trim(),
                authText: ACCOUNT_VERIFICATION_AUTH_TEXT,
            });

            if (isSettlementMode) {
                await completeSettlementPayment(
                    meetingId,
                    settlementInfo.feeEventId,
                    settlementInfo.memberId,
                    {
                        withdrawalAccountNo: selectedAccount?.accountNo || '',
                    },
                );
                window.alert(`${numericAmount.toLocaleString('ko-KR')}원 정산 납부를 완료했습니다.`);
                navigate(-1);
            } else {
                await transferAccount(selectedAccountId, verification.pendingPayload);

                if (isMerchantMode) {
                    markMerchantPaymentComplete();
                } else {
                    window.alert(`${numericAmount.toLocaleString('ko-KR')}원 송금을 완료했습니다.`);
                    navigate('/profile/history');
                }
            }
        } catch (error) {
            setErrorMessage(error.message || '계좌 인증 또는 이체에 실패했습니다.');
        } finally {
            setVerification((prev) => ({ ...prev, isConfirming: false }));
        }
    };

    const handleCompletionPrimaryAction = () => {
        if (meetingId) {
            navigate(`/groups/${meetingId}/expenses`);
            return;
        }

        navigate('/profile/history');
    };

    const handleCompletionSecondaryAction = () => {
        if (returnPath) {
            navigate(returnPath);
            return;
        }

        navigate(-1);
    };

    if (completionInfo) {
        return (
            <div className="transfer-main-container">
                <header className="detail-header">
                    <div className="tr-header-back" data-title="결제 완료" onClick={handleCompletionSecondaryAction}>
                        <ChevronLeft size={20} />
                        <span>뒤로</span>
                    </div>
                    <div className="header-actions">
                        <NotificationDropdown />
                        <GroupContextMenu groupId={meetingId} groupName={meetingTitle} />
                    </div>
                </header>

                <div className="transfer-content merchant-complete-view">
                    <section className="merchant-complete-hero">
                        <div className="merchant-complete-icon">
                            <CheckCircle2 size={40} />
                        </div>
                        <h2 className="content-title">결제가 완료되었습니다</h2>
                        <p className="merchant-complete-description">
                            상점 정산 계좌로 결제 금액이 정상적으로 이체되었습니다.
                        </p>
                    </section>

                    <section className="merchant-receipt-card">
                        <div className="merchant-receipt-header">
                            <div className="merchant-receipt-badge">
                                <Receipt size={16} />
                                <span>결제 영수증</span>
                            </div>
                            <span className="merchant-receipt-datetime">
                                {formatReceiptDateTime(completionInfo.completedAt)}
                            </span>
                        </div>

                        <div className="merchant-receipt-row">
                            <span>상점</span>
                            <strong>{completionInfo.merchantName}</strong>
                        </div>
                        <div className="merchant-receipt-row">
                            <span>상품</span>
                            <strong>{completionInfo.productName}</strong>
                        </div>
                        <div className="merchant-receipt-row">
                            <span>결제 금액</span>
                            <strong>{formatMoney(completionInfo.amount)}</strong>
                        </div>
                        <div className="merchant-receipt-row">
                            <span>가맹점 계좌</span>
                            <strong data-selectable="true">
                                {completionInfo.bankName} {maskMerchantAccountNo(completionInfo.accountNo)}
                            </strong>
                        </div>
                    </section>

                    <div className="merchant-complete-actions">
                        <button type="button" className="main-transfer-btn" onClick={handleCompletionPrimaryAction}>
                            지출내역 보기
                        </button>
                        <button
                            type="button"
                            className="merchant-secondary-btn"
                            onClick={handleCompletionSecondaryAction}
                        >
                            이전 화면으로 돌아가기
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="transfer-main-container">
            <header className="detail-header">
                <div className="tr-header-back" data-title={headerTitle} onClick={() => navigate(-1)}>
                    <ChevronLeft size={20} />
                    <span>뒤로</span>
                </div>
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu groupId={meetingId} groupName={meetingTitle} />
                </div>
            </header>

            <div className="transfer-content">
                <h2 className="content-title">{headerTitle}</h2>
                {errorMessage && <p className="transfer-error-message">{errorMessage}</p>}

                {isMerchantMode && (
                    <section className="merchant-payment-summary">
                        <div className="merchant-summary-header">
                            <div className="merchant-summary-badge">
                                <Store size={16} />
                                <span>상점 결제 (임시)</span>
                            </div>
                            <span className="merchant-summary-bank" data-selectable="true">
                                {merchantPayment.bankName || depositBank.name} {maskMerchantAccountNo(depositAccountNo)}
                            </span>
                        </div>
                        <div className="merchant-summary-title">{merchantPayment.merchantName}</div>
                        <div className="merchant-summary-product">{merchantPayment.productName}</div>
                        <div className="merchant-summary-amount">{formatMoney(numericAmount)}</div>
                    </section>
                )}

                <div className="transfer-form-layout">
                    <section className="form-section">
                        <label className="section-label">출금 계좌</label>
                        {isMerchantMode ? (
                            <div className="locked-summary-card">
                                <div className="locked-summary-main">
                                    <strong>{selectedAccount?.bankName || '모임 공용 계좌'}</strong>
                                    <span data-selectable="true">{selectedAccount?.accountNo || '모임 공용 계좌를 찾는 중입니다.'}</span>
                                </div>
                                <span className="locked-summary-meta">
                                    {selectedAccount?.meetingName || meetingTitle || '모임 결제 전용'}
                                </span>
                            </div>
                        ) : (
                            <select
                                className="styled-input transfer-select-input"
                                value={selectedAccountId}
                                onChange={(event) => setSelectedAccountId(event.target.value)}
                                disabled={isLoadingAccounts || accounts.length === 0 || isSettlementMode}
                            >
                                <option value="">출금 계좌를 선택해 주세요</option>
                                {accounts.map((account) => (
                                    <option key={account.accountId} value={account.accountId}>
                                        {account.accountType === 'MEETING'
                                            ? `${account.bankName} ${account.accountNo} [${account.meetingName}]`
                                            : `${account.bankName} ${account.accountNo} [내 계좌]`}
                                    </option>
                                ))}
                            </select>
                        )}
                    </section>

                    <section className="form-section">
                        <label className="section-label">{isMerchantMode ? '결제 계좌' : '입금 계좌번호'}</label>
                        {isMerchantMode ? (
                            <div className="locked-summary-card merchant-lock-card">
                                <div className="locked-summary-main">
                                    <strong>{merchantPayment.merchantName}</strong>
                                    <span data-selectable="true">{merchantPayment.bankName || depositBank.name} {maskMerchantAccountNo(depositAccountNo)}</span>
                                </div>
                                <span className="locked-summary-meta">{merchantPayment.categoryName}</span>
                            </div>
                        ) : (
                            <>
                                <div className="input-with-icon">
                                    <input
                                        type="text"
                                        className="styled-input"
                                        placeholder="계좌번호를 입력해 주세요"
                                        value={depositAccountNo}
                                        onChange={handleDepositAccountChange}
                                        readOnly={isSettlementMode}
                                        aria-readonly={isSettlementMode}
                                    />
                                    <Search size={18} className="input-deco-icon" />
                                </div>
                                {recipientName && (
                                    <div className="recipient-preview animate-fade-in">
                                        <CheckCircle2 size={14} className="text-primary" />
                                        <span>받는 계좌: <strong>{recipientName}</strong></span>
                                    </div>
                                )}
                            </>
                        )}
                    </section>

                    <section className="form-section">
                        <label className="section-label">{isMerchantMode ? '결제 금액' : '보낼 금액'}</label>
                        {isMerchantMode ? (
                            <div className="locked-summary-card amount-lock-card">
                                <div className="locked-summary-main">
                                    <strong>{formatMoney(numericAmount)}</strong>
                                    <span>{merchantPayment.productName}</span>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="amount-input-wrapper">
                                    <input
                                        type="text"
                                        className="amount-input"
                                        placeholder="0"
                                        value={amount ? formatNumber(amount) : ''}
                                        onChange={handleAmountChange}
                                        readOnly={isSettlementMode}
                                        aria-readonly={isSettlementMode}
                                    />
                                    <span className="currency-unit">원</span>
                                </div>
                                {!isSettlementMode && (
                                    <div className="quick-amount-btns">
                                    {quickAmounts.map((quickAmount) => (
                                        <button key={quickAmount} type="button" onClick={() => addAmount(quickAmount)}>
                                            +{quickAmount / 10000}만
                                        </button>
                                    ))}
                                    <button type="button" onClick={() => setAmount(String(selectedAccount?.accountBalance || 0))}>
                                        전액
                                    </button>
                                    </div>
                                )}
                            </>
                        )}

                        {selectedAccount && numericAmount > 0 && (
                            <div className={`balance-prediction ${isBalanceNegative ? 'negative' : ''}`}>
                                <Wallet size={14} />
                                <span>
                                    {isMerchantMode ? '결제 후 잔액' : '이체 후 잔액'}: <strong>{formatMoney(remainingBalance)}</strong>
                                </span>
                                {isBalanceNegative && <span className="balance-error">잔액이 부족합니다</span>}
                            </div>
                        )}
                    </section>

                    {verification.needed && (
                        <section className="form-section">
                            <label className="section-label">1원 인증</label>
                            {verification.notice && (
                                <div className="recipient-preview animate-fade-in">{verification.notice}</div>
                            )}
                            <div className="input-with-icon">
                                <input
                                    type="text"
                                    className="styled-input"
                                    placeholder="인증 코드를 입력해 주세요"
                                    value={verification.authCode}
                                    onChange={(event) =>
                                        setVerification((prev) => ({
                                            ...prev,
                                            authCode: event.target.value.replace(/[^0-9]/g, ''),
                                        }))
                                    }
                                />
                            </div>
                            <div className="quick-amount-btns">
                                <button
                                    type="button"
                                    onClick={() => startVerificationFlow(verification.pendingPayload)}
                                    disabled={verification.isSending}
                                >
                                    {verification.isSending ? '코드 재발송 중...' : '코드 재발송'}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmVerification}
                                    disabled={verification.isConfirming || !verification.authCode.trim()}
                                >
                                    {verification.isConfirming ? '인증 확인 중...' : '인증 후 진행'}
                                </button>
                            </div>
                        </section>
                    )}
                </div>

                <div className="transfer-footer">
                    <button
                        className="main-transfer-btn"
                        disabled={!canSubmit}
                        onClick={handleTransfer}
                    >
                        {isSubmitting
                            ? (isMerchantMode ? '결제 처리 중...' : '이체 처리 중...')
                            : (isMerchantMode
                                ? `${numericAmount.toLocaleString('ko-KR')}원 결제하기`
                                : `${numericAmount.toLocaleString('ko-KR')}원 이체하기`)}
                    </button>

                    {isMerchantMode && (
                        <p className="merchant-submit-guide">
                            결제 시 상점 정산 계좌로 즉시 이체되며, 모임 지출내역에 함께 반영됩니다.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TransferPage;
