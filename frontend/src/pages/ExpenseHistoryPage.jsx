import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import {
    getMeetingTransactionCalendar,
    getMeetingTransactions,
} from '../api/accounts';
import { getMeetingDetail } from '../api/meetings';
import { formatMoney } from '../lib/formatters';
import {
    getTransactionTypeLabel,
    groupTransactionsByDate,
    isDepositTransaction,
    TRANSACTION_TYPE_OPTIONS,
} from '../lib/transactions';

const ExpenseHistoryPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [meetingName, setMeetingName] = useState('');
    const [currentDate, setCurrentDate] = useState(() => new Date());
    const [transactionType, setTransactionType] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [transactions, setTransactions] = useState([]);
    const [calendarItems, setCalendarItems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');

    const year = String(currentDate.getFullYear());
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');

    useEffect(() => {
        let isMounted = true;

        async function loadMeetingTransactions() {
            setIsLoading(true);
            setErrorMessage('');

            try {
                const [detailResponse, transactionsResponse, calendarResponse] = await Promise.all([
                    getMeetingDetail(id),
                    getMeetingTransactions(id, {
                        year,
                        month,
                        transactionType,
                        category: selectedCategory,
                    }),
                    getMeetingTransactionCalendar(id, {
                        year,
                        month,
                    }),
                ]);

                if (!isMounted) {
                    return;
                }

                setMeetingName(detailResponse?.title || '');
                setTransactions(Array.isArray(transactionsResponse) ? transactionsResponse : []);
                setCalendarItems(Array.isArray(calendarResponse) ? calendarResponse : []);
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '모임 거래 내역을 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadMeetingTransactions();

        return () => {
            isMounted = false;
        };
    }, [id, month, selectedCategory, transactionType, year]);

    const categoryOptions = useMemo(() => {
        const categories = transactions
            .map((transaction) => transaction.categoryName)
            .filter(Boolean);
        const unique = Array.from(new Set(categories));

        if (selectedCategory && !unique.includes(selectedCategory)) {
            unique.unshift(selectedCategory);
        }

        return unique;
    }, [selectedCategory, transactions]);

    const groupedTransactions = useMemo(
        () => groupTransactionsByDate(transactions),
        [transactions],
    );

    const monthlyWithdrawal = useMemo(
        () => calendarItems.reduce((sum, item) => sum + Number(item.withdrawalAmount || 0), 0),
        [calendarItems],
    );

    const monthlyDeposit = useMemo(
        () => calendarItems.reduce((sum, item) => sum + Number(item.depositAmount || 0), 0),
        [calendarItems],
    );

    const shiftMonth = (offset) => {
        setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
    };

    return (
        <PageShell
            title="모임 지출 내역"
            backTo={`/groups/${id}`}
            actions={(
                <>
                    <NotificationDropdown />
                    <GroupContextMenu groupId={id} groupName={meetingName} />
                </>
            )}
        >
            <div className="integration-stack">
                {errorMessage && <div className="integration-error">{errorMessage}</div>}

                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div>
                            <h2 className="integration-card__title">{meetingName || '모임 계좌'}</h2>
                            <p className="integration-card__description">
                                모임 공용 계좌 거래와 달력 집계를 같은 화면에서 확인합니다.
                            </p>
                        </div>
                        <div className="integration-inline">
                            <button type="button" onClick={() => shiftMonth(-1)}>
                                <ChevronLeft size={18} />
                            </button>
                            <strong className="integration-section-title">{`${year}년 ${Number(month)}월`}</strong>
                            <button type="button" onClick={() => shiftMonth(1)}>
                                <ChevronRight size={18} />
                            </button>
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

                <Card className="integration-card">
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

                    {categoryOptions.length > 0 && (
                        <div className="integration-inline">
                            <button
                                type="button"
                                className={selectedCategory === '' ? 'integration-chip' : 'integration-chip integration-chip--muted'}
                                onClick={() => setSelectedCategory('')}
                            >
                                전체 카테고리
                            </button>
                            {categoryOptions.map((category) => (
                                <button
                                    key={category}
                                    type="button"
                                    className={selectedCategory === category ? 'integration-chip' : 'integration-chip integration-chip--muted'}
                                    onClick={() => setSelectedCategory(category)}
                                >
                                    {category}
                                </button>
                            ))}
                        </div>
                    )}
                </Card>

                <div className="integration-grid integration-grid--2">
                    <Card className="integration-card">
                        <h3 className="integration-card__title">달력 집계</h3>
                        {calendarItems.length === 0 ? (
                            <div className="integration-empty">달력 집계 데이터가 없습니다.</div>
                        ) : (
                            <div className="integration-list">
                                {calendarItems.map((item) => (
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
                        {isLoading && <div className="integration-note">거래 내역을 불러오는 중입니다.</div>}

                        {!isLoading && groupedTransactions.length === 0 && (
                            <div className="integration-empty">선택한 조건의 거래가 없습니다.</div>
                        )}

                        {!isLoading && groupedTransactions.length > 0 && (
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
                                                    {!isDepositTransaction(transaction.transactionType) && (
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => navigate(`/timeline?groupId=${id}`)}
                                                        >
                                                            타임라인 보기
                                                        </Button>
                                                    )}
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

export default ExpenseHistoryPage;
