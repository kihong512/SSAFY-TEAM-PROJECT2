import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowDownLeft,
    ArrowUpRight,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import cardImg from '../assets/char-card.png';
import { getAccountTransactions, getMyAccounts } from '../api/accounts';
import { formatNumber } from '../lib/formatters';
import { buildCalendarSummaryFromTransactions, isDepositTransaction } from '../lib/transactions';
import './TransferHistoryPage.css';

const TRANSACTION_TYPE_OPTIONS = ['전체', '입금', '출금'];

function toMonthDayLabel(dateValue) {
    if (!dateValue) {
        return '-';
    }

    const parsedDate = new Date(`${dateValue}T00:00:00`);
    if (Number.isNaN(parsedDate.getTime())) {
        return dateValue;
    }

    return `${parsedDate.getMonth() + 1}/${parsedDate.getDate()}`;
}

function buildTransferGroups(transactions) {
    const grouped = new Map();

    transactions.forEach((transaction, index) => {
        const dateLabel = toMonthDayLabel(transaction.transactionDate);
        const item = {
            id: `${transaction.transactionDate || 'date'}-${transaction.transactionTime || 'time'}-${index}`,
            type: isDepositTransaction(transaction.transactionType) ? 'in' : 'out',
            name: transaction.transactionSummary || transaction.merchantName || '거래 내역',
            time: (transaction.transactionTime || '--:--').slice(0, 5),
            amount: formatNumber(transaction.transactionBalance || 0),
            balance: formatNumber(transaction.transactionAfterBalance || 0),
        };

        if (!grouped.has(dateLabel)) {
            grouped.set(dateLabel, []);
        }

        grouped.get(dateLabel).push(item);
    });

    return Array.from(grouped.entries()).map(([date, items]) => ({ date, items }));
}

function buildCalendarDays(year, month, calendarSummary) {
    const daysInMonth = new Date(year, month, 0).getDate();
    const summaryMap = new Map(
        calendarSummary.map((item) => [toMonthDayLabel(item.date), item]),
    );

    return Array.from({ length: daysInMonth }, (_, index) => {
        const date = index + 1;
        const monthDayLabel = `${month}/${date}`;
        const summary = summaryMap.get(monthDayLabel);
        const today = new Date();

        return {
            date,
            has: Boolean(summary),
            inp: summary?.depositAmount ? formatNumber(summary.depositAmount) : null,
            out: summary?.withdrawalAmount ? formatNumber(summary.withdrawalAmount) : null,
            isToday:
                today.getFullYear() === year
                && today.getMonth() + 1 === month
                && today.getDate() === date,
            dateStr: monthDayLabel,
        };
    });
}

const TransferHistoryPage = () => {
    const navigate = useNavigate();
    const [transactionType, setTransactionType] = useState('전체');
    const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
    const [currentMonth, setCurrentMonth] = useState(() => new Date().getMonth() + 1);
    const [currentYear, setCurrentYear] = useState(() => new Date().getFullYear());
    const [isYearPickerOpen, setIsYearPickerOpen] = useState(false);
    const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState(() => new Date().getDate());
    const [accounts, setAccounts] = useState([]);
    const [selectedAccountId, setSelectedAccountId] = useState('');
    const [transactions, setTransactions] = useState([]);
    const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);
    const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [visibleGroupsCount, setVisibleGroupsCount] = useState(3);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const yearPickerRef = useRef(null);
    const monthPickerRef = useRef(null);
    const typePickerRef = useRef(null);
    const loadMoreRef = useRef(null);
    const groupRefs = useRef({});

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (yearPickerRef.current && !yearPickerRef.current.contains(event.target)) {
                setIsYearPickerOpen(false);
            }
            if (monthPickerRef.current && !monthPickerRef.current.contains(event.target)) {
                setIsMonthPickerOpen(false);
            }
            if (typePickerRef.current && !typePickerRef.current.contains(event.target)) {
                setIsTypeDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        let isMounted = true;

        async function loadAccounts() {
            setIsLoadingAccounts(true);
            setErrorMessage('');

            try {
                const response = await getMyAccounts();
                const nextAccounts = Array.isArray(response) ? response : [];

                if (!isMounted) {
                    return;
                }

                setAccounts(nextAccounts);
                setSelectedAccountId(String(nextAccounts[0]?.accountId || ''));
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
            setTransactions([]);
            return undefined;
        }

        let isMounted = true;

        async function loadTransactions() {
            setIsLoadingTransactions(true);
            setErrorMessage('');

            try {
                const response = await getAccountTransactions(selectedAccountId, {
                    year: String(currentYear),
                    month: String(currentMonth).padStart(2, '0'),
                });

                if (isMounted) {
                    setTransactions(Array.isArray(response) ? response : []);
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
    }, [currentMonth, currentYear, selectedAccountId]);

    const filteredTransactions = useMemo(() => {
        if (transactionType === '전체') {
            return transactions;
        }

        return transactions.filter((item) =>
            transactionType === '입금'
                ? isDepositTransaction(item.transactionType)
                : !isDepositTransaction(item.transactionType),
        );
    }, [transactionType, transactions]);

    const transfers = useMemo(
        () => buildTransferGroups(filteredTransactions),
        [filteredTransactions],
    );

    const calendarSummary = useMemo(
        () => buildCalendarSummaryFromTransactions(transactions),
        [transactions],
    );

    const calendarDays = useMemo(
        () => buildCalendarDays(currentYear, currentMonth, calendarSummary),
        [calendarSummary, currentMonth, currentYear],
    );

    const emptyStartDays = useMemo(() => {
        const firstDay = new Date(currentYear, currentMonth - 1, 1).getDay();
        return Array(firstDay).fill(null);
    }, [currentMonth, currentYear]);

    const totalOutAmount = useMemo(() => {
        const total = transactions.reduce((sum, item) => {
            if (!isDepositTransaction(item.transactionType)) {
                return sum + Number(item.transactionBalance || 0);
            }
            return sum;
        }, 0);

        return formatNumber(total);
    }, [transactions]);

    const selectedAccount = useMemo(
        () => accounts.find((account) => String(account.accountId) === selectedAccountId) || null,
        [accounts, selectedAccountId],
    );

    const loadMoreGroups = useCallback(() => {
        if (visibleGroupsCount >= transfers.length) {
            return;
        }

        setIsLoadingMore(true);
        window.setTimeout(() => {
            setVisibleGroupsCount((prev) => prev + 2);
            setIsLoadingMore(false);
        }, 500);
    }, [transfers.length, visibleGroupsCount]);

    useEffect(() => {
        setVisibleGroupsCount(3);
    }, [currentMonth, currentYear, selectedAccountId, transactionType]);

    useEffect(() => {
        if (!loadMoreRef.current) {
            return undefined;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting && !isLoadingMore) {
                    loadMoreGroups();
                }
            },
            { threshold: 0.1 },
        );

        observer.observe(loadMoreRef.current);
        return () => observer.disconnect();
    }, [isLoadingMore, loadMoreGroups]);

    const displayedGroups = useMemo(
        () => transfers.slice(0, visibleGroupsCount),
        [transfers, visibleGroupsCount],
    );

    const weekLabels = ['일', '월', '화', '수', '목', '금', '토'];

    const handlePrevMonth = () => {
        if (currentMonth === 1) {
            setCurrentMonth(12);
            setCurrentYear((prev) => prev - 1);
            return;
        }

        setCurrentMonth((prev) => prev - 1);
    };

    const handleNextMonth = () => {
        if (currentMonth === 12) {
            setCurrentMonth(1);
            setCurrentYear((prev) => prev + 1);
            return;
        }

        setCurrentMonth((prev) => prev + 1);
    };

    const scrollToDate = (dateStr) => {
        const element = groupRefs.current[dateStr];
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const renderStickyHeader = () => (
        <div className="th-dynamic-sticky-header">
            <div
                className="header-title"
                style={{
                    margin: 0,
                    fontSize: '1.1rem',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                }}
                onClick={() => navigate(-1)}
            >
                <ChevronLeft size={20} color="white" />
                이체 내역
            </div>
            <div className="th-header-actions">
                <NotificationDropdown iconColor="white" />
                <GroupContextMenu iconColor="white" />
            </div>
        </div>
    );

    return (
        <div className="transfer-history-container">
            <header className="detail-header th-desktop-only-flex">
                <div className="th-header-back" onClick={() => navigate(-1)}>
                    <ChevronLeft size={20} />
                    <span>뒤로</span>
                </div>
                <div className="th-header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu />
                </div>
            </header>

            <div className="th-mobile-only">{renderStickyHeader()}</div>

            <div className="th-page-layout-wrapper">
                <aside className="th-sidebar-content">
                    <section className="th-summary-card">
                        <div className="th-desktop-only">
                            <div className="th-card-wrapper">
                                <div className="th-card-top-group">
                                    <div className="th-card-bank">
                                        {selectedAccount?.bankName || '대표 계좌'}
                                    </div>
                                    <div className="th-card-account-number">
                                        {selectedAccount?.accountNo || '계좌가 없습니다'}
                                    </div>
                                </div>

                                <div className="th-card-bottom-group">
                                    <div className="th-card-period-label">
                                        {`${currentYear}년 ${currentMonth}월 총 이체 금액`}
                                    </div>
                                    <div className="th-card-balance">₩ {totalOutAmount}</div>
                                    <div className="th-card-balance-label">
                                        통장 잔액: ₩ {formatNumber(selectedAccount?.accountBalance || 0)}
                                    </div>
                                </div>

                                <img src={cardImg} alt="" className="th-card-deco" />
                            </div>
                        </div>

                        <div className="th-mobile-only">
                            <div className="th-card-top-info">
                                <div className="th-card-title-area">
                                    <div className="th-card-header-group">
                                        <div className="th-group-name">
                                            {selectedAccount?.bankName || '대표 계좌'}
                                        </div>
                                        <div
                                            className="th-card-account-number"
                                            style={{
                                                color: 'rgba(255,255,255,0.8)',
                                                fontSize: '0.85rem',
                                            }}
                                        >
                                            {selectedAccount?.accountNo || '계좌가 없습니다'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="th-summary-title">
                                {`${currentYear}년 ${currentMonth}월 총 이체 금액`}
                            </div>
                            <div className="th-summary-amount">
                                <span>₩ </span>
                                {totalOutAmount}
                            </div>
                            <div className="th-summary-balance">
                                {`통장 잔고: ₩ ${formatNumber(selectedAccount?.accountBalance || 0)}`}
                            </div>
                            <img src={cardImg} alt="Character" className="th-card-char-illustration" />
                        </div>
                    </section>

                    <section className="th-spending-calendar">
                        <div className="th-calendar-header">
                            <div className="th-month-selector">
                                <button onClick={handlePrevMonth} className="icon-btn-sm" type="button">
                                    <ChevronLeft size={16} color="#AAA" />
                                </button>
                                <div className="th-picker-container">
                                    <div className="th-year-picker-wrap" ref={yearPickerRef}>
                                        <span
                                            className="th-calendar-year-label"
                                            onClick={() => {
                                                setIsYearPickerOpen((prev) => !prev);
                                                setIsMonthPickerOpen(false);
                                            }}
                                        >
                                            {currentYear}년
                                        </span>
                                        {isYearPickerOpen && (
                                            <div className="th-picker-dropdown">
                                                {Array.from({ length: 11 }, (_, index) => currentYear - 5 + index).map((year) => (
                                                    <div
                                                        key={year}
                                                        className={`th-picker-item ${currentYear === year ? 'active' : ''}`}
                                                        onClick={() => {
                                                            setCurrentYear(year);
                                                            setIsYearPickerOpen(false);
                                                        }}
                                                    >
                                                        {year}년
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div className="th-month-picker-wrap" ref={monthPickerRef}>
                                        <span
                                            className="th-calendar-month-label"
                                            onClick={() => {
                                                setIsMonthPickerOpen((prev) => !prev);
                                                setIsYearPickerOpen(false);
                                            }}
                                        >
                                            {currentMonth}월
                                        </span>
                                        {isMonthPickerOpen && (
                                            <div className="th-picker-dropdown">
                                                {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
                                                    <div
                                                        key={month}
                                                        className={`th-picker-item ${currentMonth === month ? 'active' : ''}`}
                                                        onClick={() => {
                                                            setCurrentMonth(month);
                                                            setIsMonthPickerOpen(false);
                                                        }}
                                                    >
                                                        {month}월
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <button onClick={handleNextMonth} className="icon-btn-sm" type="button">
                                    <ChevronRight size={16} color="#AAA" />
                                </button>
                            </div>
                        </div>
                        <div className="th-calendar-grid">
                            {weekLabels.map((label) => (
                                <div key={label} className="th-grid-label">
                                    {label}
                                </div>
                            ))}
                            {emptyStartDays.map((_, index) => (
                                <div key={`empty-${index}`} className="th-grid-empty" />
                            ))}
                            {calendarDays.map((day) => (
                                <div
                                    key={day.date}
                                    className={`th-grid-day-item ${day.isToday ? 'today' : ''} ${day.has ? 'has-expense' : ''} ${selectedDate === day.date ? 'selected' : ''} ${!day.has ? 'disabled' : ''}`}
                                    onClick={() => {
                                        if (!day.has) {
                                            return;
                                        }
                                        setSelectedDate(day.date);
                                        if (day.dateStr) {
                                            scrollToDate(day.dateStr);
                                        }
                                    }}
                                >
                                    <div className="th-date-circle">{day.date}</div>
                                    <div className="th-daily-amounts-box">
                                        {day.inp && <div className="th-daily-income">+{day.inp}</div>}
                                        {day.out && <div className="th-daily-expense">-{day.out}</div>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                </aside>

                <main className="th-main-content">
                    <div className="th-transaction-filters">
                        <div className="th-type-selector-wrap" ref={typePickerRef}>
                            <div
                                className="th-type-selector-header"
                                onClick={() => setIsTypeDropdownOpen((prev) => !prev)}
                            >
                                <span>{transactionType}</span>
                                <ChevronDown size={16} className={isTypeDropdownOpen ? 'rotate' : ''} />
                            </div>
                            {isTypeDropdownOpen && (
                                <div className="th-picker-dropdown">
                                    {TRANSACTION_TYPE_OPTIONS.map((type) => (
                                        <div
                                            key={type}
                                            className={`th-picker-item ${transactionType === type ? 'active' : ''}`}
                                            onClick={() => {
                                                setTransactionType(type);
                                                setIsTypeDropdownOpen(false);
                                            }}
                                        >
                                            {type}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <section className="th-transfer-list">
                        {errorMessage && <div className="th-empty-state">{errorMessage}</div>}
                        {!errorMessage && isLoadingAccounts && (
                            <div className="th-empty-state">계좌 정보를 불러오는 중입니다.</div>
                        )}
                        {!errorMessage && !isLoadingAccounts && accounts.length === 0 && (
                            <div className="th-empty-state">연결된 계좌가 없습니다.</div>
                        )}
                        {!errorMessage && !isLoadingAccounts && accounts.length > 0 && isLoadingTransactions && (
                            <div className="th-empty-state">거래 내역을 불러오는 중입니다.</div>
                        )}

                        {!errorMessage && !isLoadingTransactions && displayedGroups.map((group) => (
                            <div
                                key={group.date}
                                className="th-transfer-group"
                                ref={(element) => {
                                    groupRefs.current[group.date] = element;
                                }}
                            >
                                <div className="th-group-date">{group.date}</div>
                                {group.items.map((item) => (
                                    <div key={item.id} className="th-item-card-wrapper">
                                        <div className="th-item-item">
                                            <div className={`th-icon-box ${item.type === 'in' ? 'deposit' : 'etc'}`}>
                                                {item.type === 'in' ? (
                                                    <ArrowDownLeft size={20} />
                                                ) : (
                                                    <ArrowUpRight size={20} />
                                                )}
                                            </div>
                                            <div className="th-item-info">
                                                <div className="th-item-name">{item.name}</div>
                                                <div className="th-item-date">{item.time}</div>
                                            </div>
                                            <div className="th-item-amount-col">
                                                <div className={`th-item-amount ${item.type === 'in' ? 'deposit' : ''}`}>
                                                    <span>{item.type === 'in' ? '+' : '-'} ₩ </span>
                                                    {item.amount}
                                                </div>
                                                <div className="th-item-after-balance">
                                                    잔액 ₩ {item.balance}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ))}

                        {!errorMessage && visibleGroupsCount < transfers.length && (
                            <div className="th-load-more-sentinel" ref={loadMoreRef}>
                                {isLoadingMore && (
                                    <div className="th-infinite-scroll-dots">
                                        <span />
                                        <span />
                                        <span />
                                    </div>
                                )}
                            </div>
                        )}

                        {!errorMessage && !isLoadingTransactions && transfers.length === 0 && accounts.length > 0 && (
                            <div className="th-empty-state">이체 내역이 없습니다.</div>
                        )}
                    </section>
                </main>
            </div>
        </div>
    );
};

export default TransferHistoryPage;
