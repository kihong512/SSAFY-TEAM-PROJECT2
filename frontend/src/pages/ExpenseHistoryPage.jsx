import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createPortal } from 'react-dom';
import {
    Bed,
    Car,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Coffee,
    MapPin,
    Receipt,
    ShoppingBag,
    Ticket,
    Utensils,
} from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import Button from '../components/ui/Button';
import {
    getMeetingTransactionCalendar,
    getMeetingTransactions,
} from '../api/accounts';
import { getMeetingDashboard } from '../api/dashboard';
import { getMeetingDetail, getMeetings } from '../api/meetings';
import { formatNumber } from '../lib/formatters';
import { isDepositTransaction } from '../lib/transactions';
import charHighfive from '../assets/char-highfive.png';
import './ExpenseHistoryPage.css';

const CATEGORY_PRESETS = [
    { name: '전체', icon: null },
    { name: '식사', icon: <Utensils size={14} /> },
    { name: '카페', icon: <Coffee size={14} /> },
    { name: '교통', icon: <Car size={14} /> },
    { name: '숙소', icon: <Bed size={14} /> },
    { name: '관광', icon: <Ticket size={14} /> },
    { name: '쇼핑', icon: <ShoppingBag size={14} /> },
    { name: '기타', icon: <Receipt size={14} /> },
];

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

function buildCalendarDays(year, month, calendarItems) {
    const daysInMonth = new Date(year, month, 0).getDate();
    const calendarMap = new Map(
        calendarItems.map((item) => [toMonthDayLabel(item.date), item]),
    );

    return Array.from({ length: daysInMonth }, (_, index) => {
        const date = index + 1;
        const dateKey = `${month}/${date}`;
        const current = calendarMap.get(dateKey);
        const today = new Date();

        return {
            date,
            hasExpense: Boolean(current),
            income: current?.depositAmount ? formatNumber(current.depositAmount) : null,
            expense: current?.withdrawalAmount ? formatNumber(current.withdrawalAmount) : null,
            isToday:
                today.getFullYear() === year
                && today.getMonth() + 1 === month
                && today.getDate() === date,
            dateStr: current ? dateKey : null,
        };
    });
}

function getCategoryName(transaction) {
    return transaction.categoryName || '기타';
}

function getCategoryIcon(category) {
    switch (category) {
        case '식사':
            return <Utensils size={24} />;
        case '카페':
            return <Coffee size={24} />;
        case '교통':
            return <Car size={24} />;
        case '숙소':
            return <Bed size={24} />;
        case '관광':
            return <Ticket size={24} />;
        case '쇼핑':
            return <ShoppingBag size={24} />;
        default:
            return <Receipt size={24} />;
    }
}

function getIconClass(category) {
    switch (category) {
        case '카페':
            return 'cafe';
        case '식사':
            return 'meal';
        case '교통':
            return 'transport';
        case '숙소':
            return 'accommodation';
        case '관광':
            return 'tour';
        case '쇼핑':
            return 'shopping';
        default:
            return 'etc';
    }
}

function buildExpenseGroups(transactions) {
    const grouped = new Map();

    transactions.forEach((transaction, index) => {
        const dateKey = toMonthDayLabel(transaction.transactionDate);
        const displayName = transaction.merchantName || transaction.transactionSummary || '지출 내역';
        const detailText = transaction.merchantName && transaction.transactionSummary !== transaction.merchantName
            ? transaction.transactionSummary
            : transaction.merchantName || transaction.transactionSummary || '';
        const item = {
            id: `${transaction.transactionDate || 'date'}-${transaction.transactionTime || 'time'}-${index}`,
            category: getCategoryName(transaction),
            name: displayName,
            time: (transaction.transactionTime || '--:--').slice(0, 5),
            amount: formatNumber(transaction.transactionBalance || 0),
            balance: formatNumber(transaction.transactionAfterBalance || 0),
            isDeposit: isDepositTransaction(transaction.transactionType),
            detail: detailText,
            transactionUniqueNo: transaction.transactionUniqueNo || '',
            timelineStatus: transaction.timelineStatus || '',
        };

        if (!grouped.has(dateKey)) {
            grouped.set(dateKey, []);
        }

        grouped.get(dateKey).push(item);
    });

    return Array.from(grouped.entries()).map(([date, items]) => ({ date, items }));
}

function buildTimelinePath(groupId, transactionUniqueNo) {
    const params = new URLSearchParams();
    params.set('groupId', String(groupId));

    if (transactionUniqueNo) {
        params.set('transactionUniqueNo', transactionUniqueNo);
    }

    return `/timeline?${params.toString()}`;
}

const ExpenseHistoryPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    // Navigation guard for deleted groups
    useEffect(() => {
        const deletedIds = JSON.parse(localStorage.getItem('deletedGroupIds') || '[]').map(String);
        if (id && deletedIds.includes(String(id))) {
            navigate('/groups', { replace: true });
        }
    }, [id, navigate]);
    const [activeCategory, setActiveCategory] = useState('전체');
    const [transactionType, setTransactionType] = useState('전체');
    const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState(() => new Date().getDate());
    const [meetingName, setMeetingName] = useState('모임');
    const [meetingAccountNo, setMeetingAccountNo] = useState('');
    const [meetingBalance, setMeetingBalance] = useState(0);
    const [calendarItems, setCalendarItems] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [visibleGroupsCount, setVisibleGroupsCount] = useState(2);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [currentMonth, setCurrentMonth] = useState(() => new Date().getMonth() + 1);
    const [currentYear, setCurrentYear] = useState(() => new Date().getFullYear());
    const [isYearPickerOpen, setIsYearPickerOpen] = useState(false);
    const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
    const groupRefs = useRef({});
    const loadMoreRef = useRef(null);

    const [myMeetings, setMyMeetings] = useState([]);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
    const titleRefMobile = useRef(null);
    const titleRefDesktop = useRef(null);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (!event.target.closest('.type-selector-container')) {
                setIsTypeDropdownOpen(false);
            }
            if (!event.target.closest('.year-picker-wrap')) {
                setIsYearPickerOpen(false);
            }
            if (!event.target.closest('.month-picker-wrap')) {
                setIsMonthPickerOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        let isMounted = true;

        async function loadExpenseData() {
            if (id === 'none') {
                setIsLoading(false);
                return;
            }
            setIsLoading(true);
            setErrorMessage('');

            try {
                const [detailResponse, dashboardResponse, transactionsResponse, calendarResponse, meetingsResponse] = await Promise.all([
                    getMeetingDetail(id),
                    getMeetingDashboard(id),
                    getMeetingTransactions(id, {
                        year: String(currentYear),
                        month: String(currentMonth).padStart(2, '0'),
                    }),
                    getMeetingTransactionCalendar(id, {
                        year: String(currentYear),
                        month: String(currentMonth).padStart(2, '0'),
                    }),
                    getMeetings(),
                ]);

                if (!isMounted) {
                    return;
                }

                setMeetingName(detailResponse?.title || '모임');
                setMeetingAccountNo(detailResponse?.accountNo || '');
                setMeetingBalance(Number(dashboardResponse?.meetingSummary?.balance || 0));
                setTransactions(Array.isArray(transactionsResponse) ? transactionsResponse : []);
                setCalendarItems(Array.isArray(calendarResponse) ? calendarResponse : []);
                setMyMeetings(Array.isArray(meetingsResponse) ? meetingsResponse : []);
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '참여 중인 모임이 없습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadExpenseData();

        return () => {
            isMounted = false;
        };
    }, [currentMonth, currentYear, id]);

    const categories = useMemo(() => {
        const existingCategories = new Set(transactions.map(getCategoryName));

        return CATEGORY_PRESETS.filter((category) =>
            existingCategories.has(category.name),
        );
    }, [transactions]);

    const filteredTransactions = useMemo(() => {
        return transactions.filter((transaction) => {
            const categoryName = getCategoryName(transaction);
            const categoryMatch = activeCategory === '전체' || categoryName === activeCategory;
            const typeMatch =
                transactionType === '전체'
                || (transactionType === '입금' && isDepositTransaction(transaction.transactionType))
                || (transactionType === '출금' && !isDepositTransaction(transaction.transactionType));

            return categoryMatch && typeMatch;
        });
    }, [activeCategory, transactionType, transactions]);

    const filteredExpenses = useMemo(
        () => buildExpenseGroups(filteredTransactions),
        [filteredTransactions],
    );

    const monthlyWithdrawal = useMemo(
        () => calendarItems.reduce((sum, item) => sum + Number(item.withdrawalAmount || 0), 0),
        [calendarItems],
    );

    const calendarDays = useMemo(
        () => buildCalendarDays(currentYear, currentMonth, calendarItems),
        [calendarItems, currentMonth, currentYear],
    );

    const emptyStartDays = useMemo(() => {
        const firstDay = new Date(currentYear, currentMonth - 1, 1).getDay();
        return Array(firstDay).fill(null);
    }, [currentMonth, currentYear]);

    const loadMoreGroups = useCallback(() => {
        if (visibleGroupsCount >= filteredExpenses.length) {
            return;
        }

        setIsLoadingMore(true);
        window.setTimeout(() => {
            setVisibleGroupsCount((prev) => prev + 1);
            setIsLoadingMore(false);
        }, 500);
    }, [filteredExpenses.length, visibleGroupsCount]);

    useEffect(() => {
        setVisibleGroupsCount(2);
    }, [activeCategory, currentMonth, currentYear, transactionType]);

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
        () => filteredExpenses.slice(0, visibleGroupsCount),
        [filteredExpenses, visibleGroupsCount],
    );

    const selectTransactionType = (type) => {
        setTransactionType(type);
        setIsTypeDropdownOpen(false);
    };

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

    useEffect(() => {
        if (!isDropdownOpen) return undefined;

        const handleClickOutside = (event) => {
            if (
                !event.target.closest('.header-title-dropdown') &&
                dropdownRef.current && !dropdownRef.current.contains(event.target)
            ) {
                setIsDropdownOpen(false);
            }
        };

        const handleCloseDropdown = () => {
            if (isDropdownOpen) setIsDropdownOpen(false);
        };

        document.addEventListener('mousedown', handleClickOutside);
        window.addEventListener('scroll', handleCloseDropdown, { passive: true });
        window.addEventListener('resize', handleCloseDropdown, { passive: true });

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('scroll', handleCloseDropdown);
            window.removeEventListener('resize', handleCloseDropdown);
        };
    }, [isDropdownOpen]);

    const handleDropdownToggle = (e, ref) => {
        e.stopPropagation();
        if (!isDropdownOpen && ref.current) {
            const rect = ref.current.getBoundingClientRect();
            setDropdownPos({
                top: rect.bottom + window.scrollY,
                left: rect.left + window.scrollX
            });
            setIsDropdownOpen(true);
        } else {
            setIsDropdownOpen(false);
        }
    };

    const renderStickyHeader = () => (
        <div className="dynamic-sticky-header visible">
            <div ref={titleRefMobile} className="header-title header-title-dropdown" style={{ margin: 0, fontSize: '1.1rem', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={(e) => handleDropdownToggle(e, titleRefMobile)}>
                {id === 'none' ? '모임 없음' : meetingName} <ChevronDown size={20} color="white" />
            </div>
            <div className="header-actions">
                <NotificationDropdown iconColor="white" />
                <GroupContextMenu iconColor="white" groupId={id} groupName={meetingName} />
            </div>
        </div>
    );

    if (errorMessage || id === 'none') {
        return (
            <div className="group-detail-page" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
                <header className="detail-header desktop-only-flex">
                    <div className="header-actions">
                        <NotificationDropdown />
                        <GroupContextMenu groupId={id} groupName={meetingName} />
                    </div>
                </header>
                <div className="mobile-only">{renderStickyHeader()}</div>
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flex: 1,
                    padding: '20px',
                    textAlign: 'center',
                    backgroundColor: 'white',
                    borderRadius: '24px',
                    margin: '32px 16px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
                }}>
                    <div style={{
                        fontSize: '3rem',
                        marginBottom: '24px'
                    }}>🔍</div>
                    <h3 style={{
                        fontSize: '1.25rem',
                        fontWeight: '700',
                        color: '#1A1A1A',
                        marginBottom: '12px',
                        lineHeight: '1.4'
                    }}>
                        참여 중인 모임이 없습니다.
                    </h3>
                    <p style={{
                        fontSize: '1rem',
                        color: '#666',
                        marginBottom: '32px',
                        lineHeight: '1.6'
                    }}>
                        먼저 모임에 가입하거나<br />새 모임을 만들어 주세요.
                    </p>
                    <Button
                        variant="primary"
                        onClick={() => navigate('/create')}
                        style={{ padding: '12px 32px' }}
                    >
                        새 모임 만들기
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="expense-history-container">
            <header className="detail-header desktop-only-flex">
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu groupId={id} groupName={meetingName} />
                </div>
            </header>

            <div className="mobile-only">{renderStickyHeader()}</div>

            <div className="page-layout-wrapper">
                <aside className="sidebar-content">
                    <section className="summary-card">
                        <div className="card-top-info">
                            <div className="card-title-area">
                                <div className="card-header-group desktop-only">
                                    <div ref={titleRefDesktop} className="group-selector-header header-title-dropdown" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={(e) => handleDropdownToggle(e, titleRefDesktop)}>
                                        <span className="group-name" style={{ color: 'white' }}>{meetingName}</span>
                                        <ChevronDown size={24} color="white" />
                                    </div>
                                </div>
                                <div className="group-account-number" data-selectable="true">
                                    {meetingAccountNo ? `계좌번호 ${meetingAccountNo}` : '계좌번호를 확인할 수 없습니다'}
                                </div>
                            </div>
                        </div>

                        <div className="summary-title">{`${currentYear}년 ${currentMonth}월 총 소비`}</div>
                        <div className="summary-amount">
                            <span>₩</span>
                            {formatNumber(monthlyWithdrawal)}
                        </div>
                        <div className="summary-balance">
                            {`통장 잔고: ₩ ${formatNumber(meetingBalance)}`}
                        </div>

                        <img src={charHighfive} alt="Character" className="card-char-illustration" />
                    </section>

                    <section className="spending-calendar">
                        <div className="calendar-header">
                            <div className="month-selector">
                                <button onClick={handlePrevMonth} className="month-btn" type="button">
                                    <ChevronLeft size={16} color="#AAA" />
                                </button>
                                <div className="picker-container">
                                    <div className="year-picker-wrap">
                                        <span
                                            className="calendar-year-label"
                                            onClick={() => {
                                                setIsYearPickerOpen((prev) => !prev);
                                                setIsMonthPickerOpen(false);
                                            }}
                                        >
                                            {currentYear}년
                                        </span>
                                        {isYearPickerOpen && (
                                            <div className="picker-dropdown year-dropdown">
                                                {Array.from({ length: 11 }, (_, index) => currentYear - 5 + index).map((year) => (
                                                    <div
                                                        key={year}
                                                        className={`picker-item ${currentYear === year ? 'active' : ''}`}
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
                                    <div className="month-picker-wrap">
                                        <span
                                            className="calendar-month-label"
                                            onClick={() => {
                                                setIsMonthPickerOpen((prev) => !prev);
                                                setIsYearPickerOpen(false);
                                            }}
                                        >
                                            {currentMonth}월
                                        </span>
                                        {isMonthPickerOpen && (
                                            <div className="picker-dropdown month-dropdown">
                                                {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
                                                    <div
                                                        key={month}
                                                        className={`picker-item ${currentMonth === month ? 'active' : ''}`}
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
                                <button onClick={handleNextMonth} className="month-btn" type="button">
                                    <ChevronRight size={16} color="#AAA" />
                                </button>
                            </div>
                        </div>
                        <div className="calendar-grid">
                            {['일', '월', '화', '수', '목', '금', '토'].map((label) => (
                                <div key={label} className="grid-label">
                                    {label}
                                </div>
                            ))}
                            {emptyStartDays.map((_, index) => (
                                <div key={`empty-${index}`} className="grid-empty" />
                            ))}
                            {calendarDays.map((day) => (
                                <div
                                    key={day.date}
                                    className={`grid-day-item ${day.isToday ? 'today' : ''} ${day.hasExpense ? 'has-expense' : ''} ${selectedDate === day.date ? 'selected' : ''} ${!day.hasExpense ? 'disabled' : ''}`}
                                    onClick={() => {
                                        if (!day.hasExpense) {
                                            return;
                                        }

                                        setSelectedDate(day.date);
                                        if (day.dateStr) {
                                            scrollToDate(day.dateStr);
                                        }
                                    }}
                                >
                                    <div className="date-circle">{day.date}</div>
                                    <div className="daily-amounts-box">
                                        {day.income && <div className="daily-income">+{day.income}</div>}
                                        {day.expense && <div className="daily-expense">-{day.expense}</div>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                </aside>

                <main className="main-content">
                    <div className="transaction-filters">
                        <div className="type-selector-container">
                            <div
                                className="type-selector-header"
                                onClick={() => setIsTypeDropdownOpen((prev) => !prev)}
                            >
                                <span>{transactionType}</span>
                                <ChevronDown size={16} className={isTypeDropdownOpen ? 'rotate' : ''} />
                            </div>
                            {isTypeDropdownOpen && (
                                <div className="type-dropdown-menu">
                                    {['전체', '입금', '출금'].map((type) => (
                                        <div
                                            key={type}
                                            className={`type-dropdown-item ${transactionType === type ? 'active' : ''}`}
                                            onClick={() => selectTransactionType(type)}
                                        >
                                            {type}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="category-chip-row">
                        {categories.map((category) => (
                            <button
                                key={category.name}
                                type="button"
                                className={`category-chip ${activeCategory === category.name ? 'active' : ''}`}
                                onClick={() => setActiveCategory(prev => prev === category.name ? '전체' : category.name)}
                            >
                                {category.icon}
                                <span>{category.name}</span>
                            </button>
                        ))}
                    </div>

                    <section className="expense-list">
                        {errorMessage && <div className="expense-empty-state">{errorMessage}</div>}
                        {!errorMessage && isLoading && (
                            <div className="expense-empty-state">지출 내역을 불러오는 중입니다.</div>
                        )}

                        {!errorMessage && !isLoading && displayedGroups.map((group) => (
                            <div
                                key={group.date}
                                className="expense-group"
                                ref={(element) => {
                                    groupRefs.current[group.date] = element;
                                }}
                            >
                                <div className="group-date">{group.date}</div>

                                {group.items.map((item) => (
                                    <div key={item.id} className="expense-item-wrapper">
                                        <div className="expense-item">
                                            <div className={`icon-box ${getIconClass(item.category)}`}>
                                                {getCategoryIcon(item.category)}
                                            </div>
                                            <div className="item-info">
                                                <div className="item-name">{item.name}</div>
                                                <div className="item-date">{item.time}</div>
                                            </div>

                                            <div className="item-amount-col">
                                                <div className={`item-amount ${item.isDeposit ? 'deposit' : ''}`}>
                                                    <span>{item.isDeposit ? '+' : '-'} ₩ </span>
                                                    {item.amount}
                                                </div>
                                                <div className="item-after-balance">잔액 ₩ {item.balance}</div>
                                            </div>
                                        </div>

                                        {!item.isDeposit && (
                                            <div
                                                className="sub-row"
                                                onClick={() => navigate(buildTimelinePath(id, item.transactionUniqueNo))}
                                            >
                                                <div className={`sub-info ${item.timelineStatus === 'PUBLISHED' ? 'sub-info-published' : 'sub-info-draft'}`}>
                                                    타임라인 새기러가기
                                                    <span className="action-arrow-wrap">
                                                        <ChevronRight size={12} color="#666" />
                                                    </span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ))}

                        {!errorMessage && visibleGroupsCount < filteredExpenses.length && (
                            <div className="load-more-sentinel" ref={loadMoreRef}>
                                {isLoadingMore && (
                                    <div className="infinite-scroll-dots">
                                        <span />
                                        <span />
                                        <span />
                                    </div>
                                )}
                            </div>
                        )}

                        {!errorMessage && !isLoading && filteredExpenses.length === 0 && (
                            <div className="expense-empty-state">입출금 내역이 없습니다.</div>
                        )}
                    </section>
                </main>
            </div>

            {isDropdownOpen && createPortal(
                <div
                    ref={dropdownRef}
                    style={{
                        position: 'absolute',
                        top: dropdownPos.top + 8,
                        left: dropdownPos.left,
                        background: 'white',
                        borderRadius: '12px',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.15)',
                        zIndex: 9999,
                        minWidth: '160px',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                    }}
                >
                    <div style={{ maxHeight: '240px', overflowY: 'auto' }}>
                        {myMeetings.map((m, idx) => (
                            <div
                                key={m.meetingId || m.id}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsDropdownOpen(false);
                                    navigate(`/groups/${m.meetingId || m.id}/expenses`);
                                }}
                                style={{
                                    padding: '14px 20px',
                                    fontSize: '1rem',
                                    borderBottom: idx === myMeetings.length - 1 ? 'none' : '1px solid #f0f0f0',
                                    cursor: 'pointer',
                                    fontWeight: Number(m.meetingId || m.id) === Number(id) ? '800' : '500',
                                    color: Number(m.meetingId || m.id) === Number(id) ? '#2A8C57' : '#333',
                                    display: 'flex',
                                    alignItems: 'center',
                                    transition: 'background-color 0.2s',
                                }}
                            >
                                {m.title}
                            </div>
                        ))}
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default ExpenseHistoryPage;
