import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import PageShell from '../components/layout/PageShell';
import Card from '../components/ui/Card';
import { getAccountTransactions, getMyAccounts } from '../api/accounts';
import { formatMoney } from '../lib/formatters';
import {
    buildCalendarSummaryFromTransactions,
    getTransactionTypeLabel,
    groupTransactionsByDate,
    isDepositTransaction,
    TRANSACTION_TYPE_OPTIONS,
} from '../lib/transactions';

const emptyAccounts = [];
const emptyTransactions = [];

const TransferHistoryPage = () => {
    const [accounts, setAccounts] = useState(emptyAccounts);
    const [selectedAccountId, setSelectedAccountId] = useState('');
    const [currentDate, setCurrentDate] = useState(() => new Date());
    const [transactionType, setTransactionType] = useState('');
    const [transactions, setTransactions] = useState(emptyTransactions);
    const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);
    const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const year = String(currentDate.getFullYear());
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');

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
                    setErrorMessage(error.message || '계좌 목록을 불러오지 못했습니다.');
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

    useEffect(() => {
        if (!selectedAccountId) {
            setTransactions(emptyTransactions);
            return;
        }

        let isMounted = true;

        async function loadTransactions() {
            setIsLoadingTransactions(true);
            setErrorMessage('');

            try {
                const response = await getAccountTransactions(selectedAccountId, {
                    year,
                    month,
                    transactionType,
                });

                if (isMounted) {
                    setTransactions(Array.isArray(response) ? response : emptyTransactions);
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '거래 내역을 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoadingTransactions(false);
                }
            }
        }

        loadTransactions();

        return () => {
            isMounted = false;
        };
    }, [month, selectedAccountId, transactionType, year]);

    const selectedAccount = accounts.find((account) => String(account.accountId) === selectedAccountId) ?? null;
    const calendarSummary = useMemo(
        () => buildCalendarSummaryFromTransactions(transactions),
        [transactions],
    );
    const groupedTransactions = useMemo(
        () => groupTransactionsByDate(transactions),
        [transactions],
    );
    const monthlyDeposit = useMemo(
        () =>
            transactions
                .filter((transaction) => isDepositTransaction(transaction.transactionType))
                .reduce((sum, transaction) => sum + Number(transaction.transactionBalance || 0), 0),
        [transactions],
    );
    const monthlyWithdrawal = useMemo(
        () =>
            transactions
                .filter((transaction) => !isDepositTransaction(transaction.transactionType))
                .reduce((sum, transaction) => sum + Number(transaction.transactionBalance || 0), 0),
        [transactions],
    );

    const shiftMonth = (offset) => {
        setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
    };

    return (
        <PageShell title="거래 내역" backTo="/profile">
            <div className="integration-stack">
                {errorMessage && <div className="integration-error">{errorMessage}</div>}

                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div>
                            <h2 className="integration-card__title">기본 개인 계좌</h2>
                            <p className="integration-card__description">
                                첫 번째 계좌를 기본값으로 사용하지만, 여러 계좌가 있으면 아래에서 바꿔 볼 수 있습니다.
                            </p>
                        </div>
                    </div>

                    {isLoadingAccounts && <div className="integration-note">계좌 정보를 불러오는 중입니다.</div>}

                    {!isLoadingAccounts && accounts.length === 0 && (
                        <div className="integration-empty">연결된 계좌가 없습니다.</div>
                    )}

                    {!isLoadingAccounts && accounts.length > 0 && (
                        <>
                            <div className="integration-field">
                                <label htmlFor="accountId">조회 계좌</label>
                                <select
                                    id="accountId"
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
                                        <span className="integration-stat__label">은행</span>
                                        <strong className="integration-stat__value">{selectedAccount.bankName}</strong>
                                    </div>
                                    <div className="integration-stat">
                                        <span className="integration-stat__label">계좌번호</span>
                                        <strong className="integration-stat__value">{selectedAccount.accountNo}</strong>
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
                    <div className="integration-card__header">
                        <div className="integration-inline">
                            <button type="button" onClick={() => shiftMonth(-1)}>
                                <ChevronLeft size={18} />
                            </button>
                            <strong className="integration-section-title">{`${year}년 ${Number(month)}월`}</strong>
                            <button type="button" onClick={() => shiftMonth(1)}>
                                <ChevronRight size={18} />
                            </button>
                        </div>
                        <div className="integration-inline">
                            {TRANSACTION_TYPE_OPTIONS.map((option) => (
                                <button
                                    key={option.value || 'all'}
                                    type="button"
                                    className={transactionType === option.value ? 'integration-chip' : 'integration-chip integration-chip--muted'}
                                    onClick={() => setTransactionType(option.value)}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="integration-stats">
                        <div className="integration-stat">
                            <span className="integration-stat__label">월 입금 합계</span>
                            <strong className="integration-stat__value">{formatMoney(monthlyDeposit)}</strong>
                        </div>
                        <div className="integration-stat">
                            <span className="integration-stat__label">월 출금 합계</span>
                            <strong className="integration-stat__value">{formatMoney(monthlyWithdrawal)}</strong>
                        </div>
                        <div className="integration-stat">
                            <span className="integration-stat__label">거래 건수</span>
                            <strong className="integration-stat__value">{transactions.length}건</strong>
                        </div>
                    </div>
                </Card>

                <div className="integration-grid integration-grid--2">
                    <Card className="integration-card">
                        <h3 className="integration-card__title">달력 요약</h3>
                        {calendarSummary.length === 0 ? (
                            <div className="integration-empty">표시할 일자별 요약이 없습니다.</div>
                        ) : (
                            <div className="integration-list">
                                {calendarSummary.map((item) => (
                                    <div key={item.date} className="integration-list-item">
                                        <div className="integration-list-item__content">
                                            <strong className="integration-list-item__title">{item.date}</strong>
                                            <span className="integration-list-item__meta">
                                                입금 {formatMoney(item.depositAmount)} · 출금 {formatMoney(item.withdrawalAmount)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>

                    <Card className="integration-card">
                        <h3 className="integration-card__title">거래 목록</h3>
                        {isLoadingTransactions && <div className="integration-note">거래 내역을 불러오는 중입니다.</div>}

                        {!isLoadingTransactions && groupedTransactions.length === 0 && (
                            <div className="integration-empty">선택한 조건에 맞는 거래가 없습니다.</div>
                        )}

                        {!isLoadingTransactions && groupedTransactions.length > 0 && (
                            <div className="integration-list">
                                {groupedTransactions.map((group) => (
                                    <div key={group.date} className="integration-stack">
                                        <strong className="integration-section-title">{group.date}</strong>
                                        {group.items.map((transaction, index) => (
                                            <div
                                                key={`${transaction.transactionDate}-${transaction.transactionTime}-${index}`}
                                                className="integration-list-item"
                                            >
                                                <div className="integration-list-item__content">
                                                    <strong className="integration-list-item__title">
                                                        {transaction.transactionSummary || transaction.merchantName || '거래'}
                                                    </strong>
                                                    <span className="integration-list-item__meta">
                                                        {`${getTransactionTypeLabel(transaction.transactionType)} · ${transaction.transactionTime || '--:--:--'}`}
                                                    </span>
                                                    {(transaction.categoryName || transaction.merchantName) && (
                                                        <span className="integration-list-item__meta">
                                                            {[transaction.categoryName, transaction.merchantName]
                                                                .filter(Boolean)
                                                                .join(' · ')}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="integration-list-item__content" style={{ alignItems: 'flex-end' }}>
                                                    <strong className="integration-list-item__value">
                                                        {formatMoney(transaction.transactionBalance)}
                                                    </strong>
                                                    <span className="integration-list-item__meta">
                                                        거래 후 잔액 {formatMoney(transaction.transactionAfterBalance)}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </PageShell>
    );
};

export default TransferHistoryPage;
