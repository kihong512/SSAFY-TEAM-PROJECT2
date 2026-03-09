import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
    Bell,
    ChevronDown,
    Menu,
    Send,
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import characterStanding from '../assets/character-standing.png';
import {
    API_PATHS,
    billingGroups,
    getBillingMembers,
    getBillingSummary,
    getBillingTransactions,
    sendBillingReminder,
    toMonthKey,
    updateBillingTransactionStatus,
} from '../data/billingMockData';
import './BillingStatusPage.css';

const moneyFormatter = new Intl.NumberFormat('ko-KR', {
    style: 'currency',
    currency: 'KRW',
    maximumFractionDigits: 0,
});

const formatMoney = (value) => moneyFormatter.format(Number(value || 0));

const isMobileView = () => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(max-width: 768px)').matches;
};

const BillingStatusPage = () => {
    const [searchParams, setSearchParams] = useSearchParams();

    const today = useMemo(() => new Date(), []);
    const defaultGroupId = useMemo(
        () => (billingGroups.length === 1 ? billingGroups[0].id : null),
        [],
    );

    const queryGroupId = useMemo(() => {
        const parsed = Number(searchParams.get('groupId'));
        return Number.isInteger(parsed) && billingGroups.some((group) => group.id === parsed)
            ? parsed
            : defaultGroupId || billingGroups[0]?.id || null;
    }, [defaultGroupId, searchParams]);

    const [selectedGroupId, setSelectedGroupId] = useState(queryGroupId);
    const [currentYear, setCurrentYear] = useState(today.getFullYear());
    const [currentMonth, setCurrentMonth] = useState(today.getMonth() + 1);
    const [isLoading, setIsLoading] = useState(false);
    const [summary, setSummary] = useState(null);
    const [members, setMembers] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [error, setError] = useState('');
    const [activeActionOffsets, setActiveActionOffsets] = useState({});
    const [swipeState, setSwipeState] = useState(null);

    const monthKey = useMemo(() => toMonthKey(currentYear, currentMonth), [currentYear, currentMonth]);
    const group = useMemo(() => billingGroups.find((item) => item.id === selectedGroupId), [selectedGroupId]);

    useEffect(() => {
        if (
            Number.isInteger(queryGroupId) &&
            queryGroupId !== selectedGroupId
        ) {
            setSelectedGroupId(queryGroupId);
        }
    }, [queryGroupId, selectedGroupId]);

    useEffect(() => {
        const nextParams = new URLSearchParams(searchParams);

        const currentQueryGroup = nextParams.get('groupId');
        const expected = Number.isInteger(selectedGroupId) ? String(selectedGroupId) : null;

        if (expected && currentQueryGroup === expected) return;
        if (expected) {
            nextParams.set('groupId', String(selectedGroupId));
        } else if (currentQueryGroup) {
            nextParams.delete('groupId');
        } else {
            return;
        }

        setSearchParams(nextParams, { replace: true });
    }, [searchParams, selectedGroupId, setSearchParams]);

    const resetSwipeState = () => {
        setActiveActionOffsets({});
        setSwipeState(null);
    };

    const loadBillingData = useCallback(async () => {
        setIsLoading(true);
        setError('');

        if (!selectedGroupId) {
            setSummary({
                groupId: null,
                month: monthKey,
                totalDue: 0,
                totalPaid: 0,
                unpaidCount: 0,
                paidCount: 0,
                remainingAmount: 0,
                paidRatePercent: 0,
                dueDate: `${monthKey}-01`,
            });
            setMembers([]);
            setTransactions([]);
            setIsLoading(false);
            return;
        }

        try {
            const [summaryData, membersData, transactionsData] = await Promise.all([
                getBillingSummary(selectedGroupId, monthKey),
                getBillingMembers(selectedGroupId, monthKey, 'all'),
                getBillingTransactions(selectedGroupId, monthKey, 'all'),
            ]);

            setSummary(summaryData);
            setMembers(membersData);
            setTransactions(transactionsData);
            resetSwipeState();
        } catch (e) {
            setError(e?.message || '납부 정보를 가져오지 못했습니다.');
            setSummary({
                groupId: selectedGroupId,
                month: monthKey,
                totalDue: 0,
                totalPaid: 0,
                unpaidCount: 0,
                paidCount: 0,
                remainingAmount: 0,
                paidRatePercent: 0,
                dueDate: `${monthKey}-01`,
            });
            setMembers([]);
            setTransactions([]);
        } finally {
            setIsLoading(false);
        }
    }, [monthKey, selectedGroupId]);

    useEffect(() => {
        loadBillingData();
    }, [loadBillingData]);

    const sortedMembers = useMemo(() => {
        return [...members].sort((a, b) => {
            const aOrder = a.status === 'unpaid' ? 0 : 1;
            const bOrder = b.status === 'unpaid' ? 0 : 1;

            if (aOrder !== bOrder) {
                return aOrder - bOrder;
            }

            return a.memberName.localeCompare(b.memberName);
        });
    }, [members]);

    const filteredTransactions = useMemo(
        () => [...transactions],
        [transactions],
    );

    const transactionsByDate = useMemo(() => {
        const grouped = {};
        filteredTransactions.forEach((transaction) => {
            const day = transaction.date;
            if (!grouped[day]) grouped[day] = [];
            grouped[day].push(transaction);
        });

        Object.values(grouped).forEach((list) => {
            list.sort((left, right) => {
                const leftTime = (left.time || '00:00').replace(':', '');
                const rightTime = (right.time || '00:00').replace(':', '');
                return leftTime.localeCompare(rightTime);
            });
        });

        return grouped;
    }, [filteredTransactions]);

    const transactionDates = useMemo(() => Object.keys(transactionsByDate).sort(), [transactionsByDate]);

    const statusCount = useMemo(
        () => ({
            all: members.length,
            paid: members.filter((member) => member.status === 'paid').length,
            unpaid: members.filter((member) => member.status === 'unpaid').length,
        }),
        [members],
    );

    const transactionSummary = useMemo(() => ({
        paidAmount: filteredTransactions
            .filter((transaction) => transaction.status === 'paid')
            .reduce((sum, tx) => sum + Number(tx.amount || 0), 0),
        unpaidAmount: filteredTransactions
            .filter((transaction) => transaction.status === 'unpaid')
            .reduce((sum, tx) => sum + Number(tx.amount || 0), 0),
        totalCount: filteredTransactions.length,
    }), [filteredTransactions]);

    const monthYearTitle = `${currentYear}년 ${currentMonth}월`;
    const monthStartDate = safeDate(summary?.dueDate);

    const dDay = useMemo(() => {
        if (!monthStartDate) return '';
        const now = new Date();
        const todayOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const dueOnly = new Date(
            monthStartDate.getFullYear(),
            monthStartDate.getMonth(),
            monthStartDate.getDate(),
        );
        const delta = Math.round((dueOnly - todayOnly) / (1000 * 60 * 60 * 24));

        if (delta > 0) return `D-${delta}`;
        if (delta === 0) return 'D-Day';
        return `D+${Math.abs(delta)}`;
    }, [monthStartDate]);

    const handleGroupChange = (event) => {
        const nextGroupId = Number(event.target.value);
        setSelectedGroupId(nextGroupId);
    };

    const toX = (event) => {
        const touchX = event.touches?.[0]?.clientX;
        return touchX ?? event.clientX ?? 0;
    };

    const handleSwipeStart = (transactionId, event) => {
        if (!isMobileView()) return;
        setSwipeState({
            id: transactionId,
            startX: toX(event),
            startOffset: activeActionOffsets[transactionId] || 0,
        });
    };

    const handleSwipeMove = (transactionId, event) => {
        if (!swipeState || swipeState.id !== transactionId || !isMobileView()) return;
        const currentX = toX(event);
        const delta = currentX - swipeState.startX;
        const nextOffset = Math.min(0, Math.max(-112, swipeState.startOffset + delta));
        setActiveActionOffsets((prev) => ({
            ...prev,
            [transactionId]: nextOffset,
        }));
    };

    const handleSwipeEnd = (transactionId) => {
        if (!swipeState || swipeState.id !== transactionId || !isMobileView()) return;

        const currentOffset = activeActionOffsets[transactionId] || 0;
        setActiveActionOffsets((prev) => ({
            ...prev,
            [transactionId]: currentOffset <= -56 ? -112 : 0,
        }));
        setSwipeState(null);
    };

    const handlePrimaryAction = async (transaction) => {
        const nextStatus = transaction.status === 'paid' ? 'unpaid' : 'paid';

        try {
            await updateBillingTransactionStatus(selectedGroupId, monthKey, transaction.id, nextStatus);
            await loadBillingData();
            setActiveActionOffsets((prev) => ({ ...prev, [transaction.id]: 0 }));
        } catch (e) {
            setError(e?.message || '상태 업데이트에 실패했습니다.');
        }
    };

    const handleReminder = async (memberId, memberName = '해당 회원') => {
        try {
            await sendBillingReminder(selectedGroupId, memberId);
            setError(`${memberName}님에게 리마인드가 전송되었습니다.`);
            setTimeout(() => {
                setError('');
            }, 1400);
        } catch (e) {
            setError(e?.message || '리마인드 전송에 실패했습니다.');
        }
    };

    useEffect(() => {
        resetSwipeState();
    }, [selectedGroupId, monthKey]);

    const hasMonthData =
        summary &&
        ((summary.totalDue || 0) > 0 || members.length > 0 || transactions.length > 0);

    const hasMonthTransactions = transactionDates.length > 0;
    const paidRatePercent = Number(summary?.paidRatePercent || 0);
    return (
        <div className="billing-status-page">
            <div className="billing-page-actions">
                <button className="billing-icon-btn" type="button" aria-label="알림">
                    <Bell size={18} />
                </button>
                <button className="billing-icon-btn" type="button" aria-label="메뉴">
                    <Menu size={18} />
                </button>
            </div>

            {error && (
                <Card className="billing-status-inline-message" role="alert">
                    {error}
                </Card>
            )}

            {isLoading ? (
                <Card className="billing-status-inline-message">납부 현황을 불러오는 중입니다.</Card>
            ) : !hasMonthData ? (
                <Card className="billing-empty-card">
                    <h2>{group?.name || '선택한 그룹'}의 {monthYearTitle} 데이터가 없습니다.</h2>
                    <p>해당 월에 납부 대상 또는 거래 내역이 없습니다.</p>
                    <p className="billing-endpoint-note">
                        API 연동 예정: {API_PATHS.status(selectedGroupId || 0, monthKey)}
                    </p>
                </Card>
            ) : (
                <div className="billing-content-wrapper">
                    <section className="dashboard-main-card">
                        <div className="card-top-info">
                            <div className="card-title-area">
                                <div className="header-title">
                                    {billingGroups.length > 1 ? (
                                        <>
                                            <span className="billing-group-title-mobile">
                                                {group?.name || '그룹 선택'}
                                            </span>
                                            {/* <ChevronDown size={22} /> */}
                                            <div className="billing-hero-group-select-wrap desktop-only">
                                                <select
                                                    value={selectedGroupId || ''}
                                                    onChange={handleGroupChange}
                                                    className="billing-group-title-select"
                                                >
                                                    {billingGroups.map((item) => (
                                                        <option key={item.id} value={item.id}>
                                                            {item.name}
                                                        </option>
                                                    ))}
                                                </select>
                                                <span className="billing-hero-caret" aria-hidden="true">
                                                    <ChevronDown size={14} />
                                                </span>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <span>{group?.name || '그룹 미선택'}</span>
                                            <ChevronDown size={22} />
                                        </>
                                    )}
                                </div>
                                <span className="info-badge">다음 회비 납부 {dDay || '미정'}</span>
                            </div>
                        </div>

                        <div className="balance-info">
                            <div className="balance-label">총 모임 잔액</div>
                            <div className="balance-amount">{formatMoney(summary?.totalDue || 0)}</div>
                            <ul className="billing-member-photo-list billing-monthly-members">
                                {sortedMembers.length === 0 && (
                                    <li className="billing-empty-inline-item">표시할 회원이 없습니다.</li>
                                )}

                                {sortedMembers.map((member) => (
                                    <li
                                        key={member.memberId}
                                        className="billing-member-photo-item"
                                        title={`${member.memberName} · ${member.status === 'paid' ? '납부완료' : '미납'}`}
                                    >
                                        <span className={`billing-member-status-dot ${member.status}`} aria-hidden="true" />
                                        <Avatar
                                            src={member.avatar}
                                            name={member.memberName}
                                            size="lg"
                                            className="billing-member-avatar"
                                        />
                                    </li>
                                ))}
                            </ul>
                            <div className="billing-monthly-summary-block">
                                <div className="billing-monthly-summary-row">
                                    <div className="monthly-fee">
                                        {monthYearTitle} · 납부 대상 {statusCount.all}명 · 납부완료 {statusCount.paid}명
                                    </div>
                                    <p className="billing-hero-progress-text">{statusCount.paid}/{statusCount.all} 납부완료</p>
                                </div>
                                <div className="billing-progress-track">
                                    <div className="billing-progress-fill" style={{ width: `${Math.max(0, Math.min(100, paidRatePercent))}%` }} />
                                </div>
                            </div>
                        </div>

                        <div className="card-illustration" aria-hidden="true">
                            <img className="character-standing" src={characterStanding} alt="" />
                        </div>
                    </section>


                <Card className="billing-transactions-card">
                    <div className="billing-card-title-row">
                        <div>
                            <h3>거래 내역</h3>
                            <p className="billing-card-subtext">총 {transactionSummary.totalCount}건</p>
                        </div>
                        <div className="billing-transaction-summary">
                            <span>완료 {formatMoney(transactionSummary.paidAmount)}</span>
                            <span>미납 {formatMoney(transactionSummary.unpaidAmount)}</span>
                        </div>
                    </div>

                    {!hasMonthTransactions && (
                        <div className="billing-empty-inline-item">필터 조건에 맞는 거래가 없습니다.</div>
                    )}

                    <div className="billing-transactions-timeline">
                        {transactionDates.map((date) => (
                            <section key={date} className="billing-date-section">
                                <div className="billing-date-section-header">
                                    <h4>{date}</h4>
                                </div>

                                <ul className="billing-transaction-list">
                                    {transactionsByDate[date].map((transaction) => {
                                        const offset = activeActionOffsets[transaction.id] || 0;
                                        return (
                                            <li key={transaction.id} className={`billing-transaction-item ${transaction.status}`}>
                                                <div
                                                    className="billing-transaction-swipe"
                                                    onTouchStart={(event) => handleSwipeStart(transaction.id, event)}
                                                    onTouchMove={(event) => handleSwipeMove(transaction.id, event)}
                                                    onTouchEnd={() => handleSwipeEnd(transaction.id)}
                                                    onMouseDown={(event) => handleSwipeStart(transaction.id, event)}
                                                    onMouseMove={(event) => handleSwipeMove(transaction.id, event)}
                                                    onMouseUp={() => handleSwipeEnd(transaction.id)}
                                                    onMouseLeave={() => handleSwipeEnd(transaction.id)}
                                                >
                                                    <div
                                                        className="billing-transaction-swipe-inner"
                                                        style={{ transform: `translateX(${offset}px)` }}
                                                    >
                                                        <div className="billing-transaction-main">
                                                            <Avatar name={transaction.memberName} size="sm" />
                                                            <div className="billing-transaction-info">
                                                                <p className="billing-transaction-member">{transaction.memberName}</p>
                                                                <p className="billing-transaction-meta">
                                                                    {transaction.time || '--'} · {transaction.category || '카테고리'}
                                                                </p>
                                                                <p className="billing-transaction-memo">{transaction.memo || '-'}</p>
                                                            </div>

                                                            <div className="billing-transaction-amount-wrap">
                                                                <strong>{formatMoney(transaction.amount || 0)}</strong>
                                                                <span
                                                                    className={
                                                                        transaction.status === 'paid'
                                                                            ? 'status-done'
                                                                            : 'status-caution'
                                                                    }
                                                                >
                                                                    {transaction.status === 'paid' ? '완료' : '미납'}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <div className="billing-transaction-mobile-actions">
                                                            <button
                                                                type="button"
                                                                className="billing-transaction-mobile-btn"
                                                                onClick={() => handlePrimaryAction(transaction)}
                                                            >
                                                                {transaction.status === 'paid' ? '미납으로 변경' : '납부완료 처리'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="billing-transaction-mobile-btn secondary"
                                                                onClick={() => handleReminder(transaction.memberId, transaction.memberName)}
                                                            >
                                                                <Send size={14} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="billing-transaction-desktop-actions">
                                                    <Button
                                                        variant={transaction.status === 'paid' ? 'outline' : 'primary'}
                                                        size="sm"
                                                        onClick={() => handlePrimaryAction(transaction)}
                                                    >
                                                        {transaction.status === 'paid' ? '미납으로 변경' : '납부완료 처리'}
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleReminder(transaction.memberId, transaction.memberName)}
                                                    >
                                                        <Send size={14} /> 리마인드
                                                    </Button>
                                                </div>

                                                <div className="billing-transaction-fallback-actions">
                                                    <button
                                                        type="button"
                                                        className="billing-transaction-mobile-btn"
                                                        onClick={() => handlePrimaryAction(transaction)}
                                                    >
                                                        {transaction.status === 'paid' ? '미납으로 변경' : '납부완료 처리'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="billing-transaction-mobile-btn secondary"
                                                        onClick={() => handleReminder(transaction.memberId, transaction.memberName)}
                                                    >
                                                        <Send size={14} />
                                                        리마인드
                                                    </button>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </section>
                        ))}
                    </div>
                </Card>
                </div>
            )}
        </div>
    );
};

function safeDate(value) {
    if (!value) return null;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return null;
    return parsed;
}

export default BillingStatusPage;


