import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { createAutoTransfer } from '../api/autotransfers';
import { getMeetings } from '../api/meetings';
import { getMyAccounts } from '../api/accounts';
import { BANK_OPTIONS } from '../lib/banks';
import { formatMoney } from '../lib/formatters';

const DESTINATION_MODES = {
    MEETING: 'meeting',
    MANUAL: 'manual',
};

const AutoTransferSetupPage = () => {
    const navigate = useNavigate();
    const [mode, setMode] = useState(DESTINATION_MODES.MEETING);
    const [meetings, setMeetings] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [meetingId, setMeetingId] = useState('');
    const [depositBankCode, setDepositBankCode] = useState(BANK_OPTIONS[0]?.code ?? '');
    const [depositAccountNo, setDepositAccountNo] = useState('');
    const [amount, setAmount] = useState('');
    const [transferDay, setTransferDay] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        let isMounted = true;

        async function loadSetupData() {
            setIsLoading(true);
            setErrorMessage('');

            try {
                const [meetingsResponse, accountsResponse] = await Promise.all([
                    getMeetings(),
                    getMyAccounts(),
                ]);

                if (!isMounted) {
                    return;
                }

                const nextMeetings = Array.isArray(meetingsResponse) ? meetingsResponse : [];
                const nextAccounts = Array.isArray(accountsResponse) ? accountsResponse : [];

                setMeetings(nextMeetings);
                setAccounts(nextAccounts);
                setMeetingId(String(nextMeetings[0]?.meetingId ?? ''));
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '자동이체 설정 화면을 준비하지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadSetupData();

        return () => {
            isMounted = false;
        };
    }, []);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setErrorMessage('');

        try {
            const payload = {
                meetingId: mode === DESTINATION_MODES.MEETING ? Number(meetingId) : null,
                depositBankCode: mode === DESTINATION_MODES.MANUAL ? depositBankCode : null,
                depositAccountNo: mode === DESTINATION_MODES.MANUAL ? depositAccountNo : null,
                amount: Number(amount),
                transferDay: Number(transferDay),
            };

            await createAutoTransfer(payload);
            navigate('/profile/auto-transfer');
        } catch (error) {
            setErrorMessage(error.message || '자동이체를 등록하지 못했습니다.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const isSubmitDisabled =
        isLoading
        || isSubmitting
        || !amount
        || !transferDay
        || (mode === DESTINATION_MODES.MEETING && !meetingId)
        || (mode === DESTINATION_MODES.MANUAL && (!depositBankCode || !depositAccountNo));

    const primaryAccount = accounts[0] ?? null;

    return (
        <PageShell title="자동이체 설정" backTo="/profile/auto-transfer">
            <div className="integration-stack">
                {errorMessage && <div className="integration-error">{errorMessage}</div>}

                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div>
                            <h2 className="integration-card__title">출금 계좌 안내</h2>
                            <p className="integration-card__description">
                                출금 계좌는 백엔드에서 최신 활성 인증 계좌를 자동으로 사용합니다.
                            </p>
                        </div>
                    </div>

                    {isLoading && <div className="integration-note">기본 계좌와 모임 정보를 불러오는 중입니다.</div>}

                    {!isLoading && !primaryAccount && (
                        <div className="integration-note">
                            사용할 개인 계좌가 없습니다. 자동이체 등록 전에 계좌를 먼저 준비해 주세요.
                        </div>
                    )}

                    {!isLoading && primaryAccount && (
                        <div className="integration-stats">
                            <div className="integration-stat">
                                <span className="integration-stat__label">기본 계좌</span>
                                <strong className="integration-stat__value">{primaryAccount.bankName}</strong>
                            </div>
                            <div className="integration-stat">
                                <span className="integration-stat__label">계좌번호</span>
                                <strong className="integration-stat__value">{primaryAccount.accountNo}</strong>
                            </div>
                            <div className="integration-stat">
                                <span className="integration-stat__label">현재 잔액</span>
                                <strong className="integration-stat__value">
                                    {formatMoney(primaryAccount.accountBalance)}
                                </strong>
                            </div>
                        </div>
                    )}
                </Card>

                <Card className="integration-card">
                    <form className="integration-form" onSubmit={handleSubmit}>
                        <div className="integration-inline">
                            <button
                                type="button"
                                className={mode === DESTINATION_MODES.MEETING ? 'integration-chip' : 'integration-chip integration-chip--muted'}
                                onClick={() => setMode(DESTINATION_MODES.MEETING)}
                            >
                                모임 계좌로 자동이체
                            </button>
                            <button
                                type="button"
                                className={mode === DESTINATION_MODES.MANUAL ? 'integration-chip' : 'integration-chip integration-chip--muted'}
                                onClick={() => setMode(DESTINATION_MODES.MANUAL)}
                            >
                                직접 입력 계좌로 자동이체
                            </button>
                        </div>

                        {mode === DESTINATION_MODES.MEETING && (
                            <div className="integration-field">
                                <label htmlFor="meetingId">대상 모임</label>
                                <select
                                    id="meetingId"
                                    value={meetingId}
                                    onChange={(event) => setMeetingId(event.target.value)}
                                >
                                    <option value="">모임을 선택해 주세요</option>
                                    {meetings.map((meeting) => (
                                        <option key={meeting.meetingId} value={meeting.meetingId}>
                                            {meeting.title}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {mode === DESTINATION_MODES.MANUAL && (
                            <div className="integration-form__row">
                                <div className="integration-field">
                                    <label htmlFor="depositBankCode">입금 은행</label>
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
                                    <label htmlFor="depositAccountNo">입금 계좌번호</label>
                                    <input
                                        id="depositAccountNo"
                                        value={depositAccountNo}
                                        onChange={(event) => setDepositAccountNo(event.target.value.replace(/[^0-9]/g, ''))}
                                        placeholder="숫자만 입력"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="integration-form__row">
                            <div className="integration-field">
                                <label htmlFor="amount">이체 금액</label>
                                <input
                                    id="amount"
                                    type="number"
                                    min="0"
                                    value={amount}
                                    onChange={(event) => setAmount(event.target.value.replace(/[^0-9]/g, ''))}
                                    placeholder="예: 30000"
                                />
                            </div>
                            <div className="integration-field">
                                <label htmlFor="transferDay">이체일</label>
                                <input
                                    id="transferDay"
                                    type="number"
                                    min="1"
                                    max="31"
                                    value={transferDay}
                                    onChange={(event) => setTransferDay(event.target.value.replace(/[^0-9]/g, ''))}
                                    placeholder="1~31"
                                />
                            </div>
                        </div>

                        <div className="integration-actions">
                            <Button type="submit" disabled={isSubmitDisabled}>
                                {isSubmitting ? '등록 중...' : '자동이체 등록'}
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        </PageShell>
    );
};

export default AutoTransferSetupPage;
