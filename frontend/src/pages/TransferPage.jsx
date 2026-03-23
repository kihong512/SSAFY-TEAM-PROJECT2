import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, Search, CheckCircle2, ChevronDown, Wallet } from 'lucide-react';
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
import { BANK_OPTIONS } from '../lib/banks';
import { formatMoney } from '../lib/formatters';
import './TransferPage.css';

const ACCOUNT_VERIFICATION_AUTH_TEXT = 'SSAFY';
const emptyAccounts = [];

const TransferPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const settlementInfo = location.state?.settlementInfo;
    const meetingId = location.state?.meetingId;
    const meetingAccountNo = location.state?.meetingAccountNo || location.state?.accountNo;
    const meetingTitle = location.state?.meetingTitle;

    const [accounts, setAccounts] = useState(emptyAccounts);
    const [selectedAccountId, setSelectedAccountId] = useState('');
    const [depositBankCode, setDepositBankCode] = useState(location.state?.bankCode || (settlementInfo ? '088' : (BANK_OPTIONS[0]?.code ?? '')));
    const [depositAccountNo, setDepositAccountNo] = useState(meetingAccountNo || '');
    const [amount, setAmount] = useState(location.state?.amount || (settlementInfo ? String(settlementInfo.amount) : ''));
    const [showBankList, setShowBankList] = useState(false);
    const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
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

        async function fetchMissingMeetingData() {
            if (settlementInfo && meetingId && !depositAccountNo) {
                try {
                    const detail = await getMeetingDetail(meetingId);
                    if (isMounted && detail?.accountNo) {
                        setDepositAccountNo(detail.accountNo);
                        setDepositBankCode('088');
                    } else if (isMounted) {
                        setErrorMessage('안내: 백엔드 상세 조회 API에서도 모임 계좌(accountNo) 값이 비어(NULL) 있습니다. DB를 확인해주세요.');
                    }
                } catch (error) {
                    console.error('Failed to load meeting details for account info', error);
                }
            }
        }

        loadAccounts();
        fetchMissingMeetingData();

        return () => {
            isMounted = false;
        };
    }, []);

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

    const selectedAccount = accounts.find((account) => String(account.accountId) === selectedAccountId) ?? null;
    const selectedBank = BANK_OPTIONS.find((bank) => bank.code === depositBankCode) ?? null;
    const numericAmount = Number(amount || 0);
    const remainingBalance = Number(selectedAccount?.accountBalance || 0) - numericAmount;
    const isBalanceNegative = remainingBalance < 0;
    const recipientName = settlementInfo && meetingTitle 
        ? `${meetingTitle} 모임 통장` 
        : (depositAccountNo.length >= 10 ? `${selectedBank?.shortName || '선택한'} 계좌` : '');

    const quickAmounts = useMemo(() => [10000, 50000, 100000], []);

    const handleAmountChange = (event) => {
        setAmount(event.target.value.replace(/[^0-9]/g, ''));
    };

    const addAmount = (value) => {
        setAmount((current) => String(Number(current || 0) + value));
    };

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
                notice: '입출금 내역에서 1원 인증 코드를 확인한 뒤 입력해주세요.',
            }));
        } catch (error) {
            setVerification((prev) => ({ ...prev, isSending: false }));
            setErrorMessage(error.message || '1원 인증을 시작하지 못했습니다.');
        }
    };

    const submitTransfer = async (payload) => {
        setIsSubmitting(true);
        setErrorMessage('');

        try {
            await transferAccount(selectedAccountId, payload);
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
        if (!selectedAccount || !selectedBank || !depositAccountNo || !numericAmount || isBalanceNegative) {
            return;
        }

        if (settlementInfo && meetingId) {
            setIsSubmitting(true);
            setErrorMessage('');
            try {
                await completeSettlementPayment(meetingId, settlementInfo.feeEventId, settlementInfo.memberId, {
                    withdrawalAccountNo: selectedAccount?.accountNo || ''
                });
                window.alert(`${numericAmount.toLocaleString('ko-KR')}원 정산 납부를 완료했습니다.`);
                navigate(-1);
            } catch (error) {
                if (error.data?.error?.code === 'ACCOUNT_003') {
                    await startVerificationFlow({});
                    return;
                }
                setErrorMessage(error.message || '정산 납부에 실패했습니다.');
            } finally {
                setIsSubmitting(false);
            }
        } else {
            await submitTransfer(buildTransferPayload());
        }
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
            if (settlementInfo && meetingId) {
                await completeSettlementPayment(meetingId, settlementInfo.feeEventId, settlementInfo.memberId, {
                    withdrawalAccountNo: selectedAccount?.accountNo || ''
                });
                window.alert(`${numericAmount.toLocaleString('ko-KR')}원 정산 납부를 완료했습니다.`);
                navigate(-1);
            } else {
                await transferAccount(selectedAccountId, verification.pendingPayload);
                window.alert(`${numericAmount.toLocaleString('ko-KR')}원 송금을 완료했습니다.`);
                navigate('/profile/history');
            }
        } catch (error) {
            setErrorMessage(error.message || '계좌 인증 또는 이체에 실패했습니다.');
        } finally {
            setVerification((prev) => ({ ...prev, isConfirming: false }));
        }
    };

    return (
        <div className="transfer-main-container">
            <header className="detail-header">
                <div className="tr-header-back" onClick={() => navigate(-1)}>
                    <ChevronLeft size={20} />
                    <span>뒤로</span>
                </div>
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu />
                </div>
            </header>

            <div className="transfer-content">
                <h2 className="content-title">이체하기</h2>
                {errorMessage && <p className="transfer-error-message">{errorMessage}</p>}
                
                <div style={{ padding: '10px', backgroundColor: '#fee', borderRadius: '4px', marginBottom: '16px', fontSize: '12px' }}>
                    <strong>시스템 디버깅용 메시지 (유저님 확인용)</strong><br />
                    - 전달받은 meetingId: {meetingId || '없음'}<br />
                    - 전달받은 meetingAccountNo: {meetingAccountNo || '없음'}<br />
                    - 현재 state(depositAccountNo): {depositAccountNo || '비어있음'}
                </div>

                <div className="transfer-form-layout">
                    <section className="form-section">
                        <label className="section-label">출금 계좌</label>
                        <select
                            className="styled-input"
                            value={selectedAccountId}
                            onChange={(event) => setSelectedAccountId(event.target.value)}
                            disabled={isLoadingAccounts || accounts.length === 0}
                        >
                            <option value="">출금 계좌를 선택해주세요</option>
                            {accounts.map((account) => (
                                <option key={account.accountId} value={account.accountId}>
                                    {`${account.bankName} ${account.accountNo}`}
                                </option>
                            ))}
                        </select>
                    </section>                    <section className="form-section">
                        <label className="section-label">은행 선택</label>
                        <div className={`bank-selector ${selectedBank ? 'selected' : ''}`} onClick={() => setShowBankList((prev) => !prev)}>
                            {selectedBank ? (
                                <div className="selected-bank-info">
                                    <div className="bank-logo-sm" style={{ backgroundColor: selectedBank.color }} />
                                    <span className="bank-name">{selectedBank.shortName}</span>
                                </div>
                            ) : <span className="selector-placeholder">은행을 선택해주세요</span>}
                            <ChevronDown size={20} className={`selector-arrow ${showBankList ? 'open' : ''}`} />
                        </div>
                        {showBankList && (
                            <div className="bank-grid-dropdown">
                                {BANK_OPTIONS.map((bank) => (
                                    <div
                                        key={bank.code}
                                        className="bank-grid-item"
                                        onClick={() => {
                                            setDepositBankCode(bank.code);
                                            setShowBankList(false);
                                        }}
                                    >
                                        <div className="bank-logo" style={{ backgroundColor: bank.color }}>{bank.shortName[0]}</div>
                                        <span>{bank.shortName}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    <section className="form-section">
                        <label className="section-label">계좌번호</label>
                        <div className="input-with-icon">
                            <input
                                type="text"
                                className="styled-input"
                                placeholder="계좌번호를 입력해주세요"
                                value={depositAccountNo}
                                onChange={(event) => setDepositAccountNo(event.target.value.replace(/[^0-9]/g, ''))}
                            />
                            <Search size={18} className="input-deco-icon" />
                        </div>
                        {recipientName && (
                            <div className="recipient-preview animate-fade-in">
                                <CheckCircle2 size={14} className="text-primary" />
                                <span>수취 계좌: <strong>{recipientName}</strong></span>
                            </div>
                        )}
                    </section>



                    <section className="form-section">
                        <label className="section-label">보낼 금액</label>
                        <div className="amount-input-wrapper">
                            <input
                                type="text"
                                className="amount-input"
                                placeholder="0"
                                value={amount ? Number(amount).toLocaleString('ko-KR') : ''}
                                onChange={handleAmountChange}
                            />
                            <span className="currency-unit">원</span>
                        </div>
                        <div className="quick-amount-btns">
                            {quickAmounts.map((quickAmount) => (
                                <button key={quickAmount} type="button" onClick={() => addAmount(quickAmount)}>
                                    +{quickAmount / 10000}만
                                </button>
                            ))}
                            <button type="button" onClick={() => setAmount(String(selectedAccount?.accountBalance || 0))}>전액</button>
                        </div>
                        {selectedAccount && amount && (
                            <div className={`balance-prediction ${isBalanceNegative ? 'negative' : ''}`}>
                                <Wallet size={14} />
                                <span>이체 후 잔액: <strong>{formatMoney(remainingBalance)}</strong></span>
                                {isBalanceNegative && <span className="balance-error">잔액이 부족합니다</span>}
                            </div>
                        )}
                    </section>

                    {verification.needed && (
                        <section className="form-section">
                            <label className="section-label">1원 인증</label>
                            {verification.notice && <div className="recipient-preview animate-fade-in">{verification.notice}</div>}
                            <div className="input-with-icon">
                                <input
                                    type="text"
                                    className="styled-input"
                                    placeholder="인증 코드를 입력해주세요"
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
                                <button type="button" onClick={() => startVerificationFlow(verification.pendingPayload)} disabled={verification.isSending}>
                                    {verification.isSending ? '재발송 중...' : '코드 재발송'}
                                </button>
                                <button type="button" onClick={handleConfirmVerification} disabled={verification.isConfirming || !verification.authCode.trim()}>
                                    {verification.isConfirming ? '인증 중...' : '인증 후 이체'}
                                </button>
                            </div>
                        </section>
                    )}
                </div>

                <div className="transfer-footer">
                    <button
                        className="main-transfer-btn"
                        disabled={
                            isLoadingAccounts
                            || isSubmitting
                            || !selectedAccount
                            || !selectedBank
                            || !depositAccountNo
                            || !numericAmount
                            || isBalanceNegative
                        }
                        onClick={handleTransfer}
                    >
                        {isSubmitting ? '이체 중...' : `${numericAmount.toLocaleString('ko-KR')} 원 이체하기`}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TransferPage;
