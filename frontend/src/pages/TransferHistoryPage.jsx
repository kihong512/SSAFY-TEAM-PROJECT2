import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronDown, ChevronRight, Bell, Menu, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import cardImg from '../assets/char-card.png';
import charHighfive from '../assets/char-highfive.png';
import './TransferHistoryPage.css';

const TransferHistoryPage = () => {
    const navigate = useNavigate();
    const [transactionType, setTransactionType] = useState('전체');
    const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
    const [currentMonth, setCurrentMonth] = useState(4);
    const [currentYear, setCurrentYear] = useState(2024);
    const [isYearPickerOpen, setIsYearPickerOpen] = useState(false);
    const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState(21);
    const yearPickerRef = useRef(null);
    const monthPickerRef = useRef(null);
    const typePickerRef = useRef(null);

    // Outside click handler to close dropdowns
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (yearPickerRef.current && !yearPickerRef.current.contains(event.target)) setIsYearPickerOpen(false);
            if (monthPickerRef.current && !monthPickerRef.current.contains(event.target)) setIsMonthPickerOpen(false);
            if (typePickerRef.current && !typePickerRef.current.contains(event.target)) setIsTypeDropdownOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Auto scroll to active item in dropdown
    useEffect(() => {
        if (isYearPickerOpen && yearPickerRef.current) {
            const active = yearPickerRef.current.querySelector('.th-picker-item.active');
            if (active) active.scrollIntoView({ block: 'nearest' });
        }
    }, [isYearPickerOpen]);

    useEffect(() => {
        if (isMonthPickerOpen && monthPickerRef.current) {
            const active = monthPickerRef.current.querySelector('.th-picker-item.active');
            if (active) active.scrollIntoView({ block: 'nearest' });
        }
    }, [isMonthPickerOpen]);

    const accountInfo = {
        bank: '신한은행',
        number: '110-452-112345',
        balance: '1,284,500',
    };

    const transfers = [
        {
            date: '4/21',
            items: [
                {
                    id: 1,
                    type: 'out',
                    name: '한강 나들이 모임 회비',
                    time: '09:00',
                    amount: '30,000',
                    balance: '1,254,500',
                },
            ],
        },
        {
            date: '4/19',
            items: [
                {
                    id: 2,
                    type: 'in',
                    name: '급여 입금',
                    time: '09:00',
                    amount: '2,500,000',
                    balance: '3,784,500',
                },
                {
                    id: 3,
                    type: 'out',
                    name: '동창회 정기 회비',
                    time: '08:30',
                    amount: '50,000',
                    balance: '1,284,500',
                },
            ],
        },
        {
            date: '4/10',
            items: [
                {
                    id: 4,
                    type: 'out',
                    name: '우리 가족 모임 회비',
                    time: '10:00',
                    amount: '20,000',
                    balance: '1,334,500',
                },
            ],
        },
        {
            date: '4/05',
            items: [
                {
                    id: 5,
                    type: 'in',
                    name: '이체 입금 (홍길동)',
                    time: '14:22',
                    amount: '100,000',
                    balance: '1,354,500',
                },
            ],
        },
        {
            date: '3/21',
            items: [
                {
                    id: 6,
                    type: 'out',
                    name: '한강 나들이 모임 회비',
                    time: '09:00',
                    amount: '30,000',
                    balance: '1,254,500',
                },
            ],
        },
        {
            date: '3/10',
            items: [
                {
                    id: 7,
                    type: 'out',
                    name: '우리 가족 모임 회비',
                    time: '10:00',
                    amount: '20,000',
                    balance: '1,274,500',
                },
            ],
        },
    ];

    const filteredTransfers = transfers.map(group => ({
        ...group,
        items: group.items.filter(item => {
            if (transactionType === '전체') return true;
            if (transactionType === '입금') return item.type === 'in';
            if (transactionType === '출금') return item.type === 'out';
            return true;
        }),
    })).filter(group => group.items.length > 0);

    const [visibleGroupsCount, setVisibleGroupsCount] = useState(3);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const loadMoreRef = useRef(null);
    const groupRefs = useRef({});

    const loadMoreGroups = useCallback(() => {
        if (visibleGroupsCount >= filteredTransfers.length) return;
        setIsLoadingMore(true);
        setTimeout(() => {
            setVisibleGroupsCount(prev => prev + 2);
            setIsLoadingMore(false);
        }, 800);
    }, [visibleGroupsCount, filteredTransfers.length]);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && !isLoadingMore) loadMoreGroups();
            },
            { threshold: 0.1 }
        );
        if (loadMoreRef.current) observer.observe(loadMoreRef.current);
        return () => { if (loadMoreRef.current) observer.unobserve(loadMoreRef.current); };
    }, [loadMoreGroups, isLoadingMore]);

    const displayedGroups = useMemo(() => filteredTransfers.slice(0, visibleGroupsCount), [filteredTransfers, visibleGroupsCount]);

    const totalOutAmount = useMemo(() => {
        const total = transfers.reduce((acc, group) => {
            const [m] = group.date.split('/').map(Number);
            if (m === currentMonth) {
                const groupSum = group.items.reduce((sum, item) => {
                    if (item.type === 'out') {
                        return sum + parseInt(item.amount.replace(/,/g, ''));
                    }
                    return sum;
                }, 0);
                return acc + groupSum;
            }
            return acc;
        }, 0);
        return total.toLocaleString();
    }, [transfers, currentMonth]);

    // Dynamic Calendar Generation
    const calendarDays = useMemo(() => {
        const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
        const days = [];

        for (let i = 1; i <= daysInMonth; i++) {
            const dateStr = `${currentMonth}/${i < 10 ? '0' + i : i}`;
            const groupData = transfers.find(g => g.date === dateStr);

            let inp = 0;
            let out = 0;

            if (groupData) {
                groupData.items.forEach(item => {
                    if (item.type === 'in') inp += parseInt(item.amount.replace(/,/g, ''));
                    else out += parseInt(item.amount.replace(/,/g, ''));
                });
            }

            days.push({
                date: i,
                has: !!groupData,
                inp: inp > 0 ? inp.toLocaleString() : null,
                out: out > 0 ? out.toLocaleString() : null,
                isToday: i === 21 && currentMonth === 4 && currentYear === 2024,
                dateStr: dateStr
            });
        }
        return days;
    }, [currentYear, currentMonth, transfers]);

    const emptyStartDays = useMemo(() => {
        const firstDay = new Date(currentYear, currentMonth - 1, 1).getDay();
        return Array(firstDay).fill(null);
    }, [currentYear, currentMonth]);

    const weekLabels = ['일', '월', '화', '수', '목', '금', '토'];

    const handlePrevMonth = () => {
        if (currentMonth === 1) { setCurrentMonth(12); setCurrentYear(y => y - 1); }
        else setCurrentMonth(m => m - 1);
    };
    const handleNextMonth = () => {
        if (currentMonth === 12) { setCurrentMonth(1); setCurrentYear(y => y + 1); }
        else setCurrentMonth(m => m + 1);
    };

    const scrollToDate = (dateStr) => {
        const el = groupRefs.current[dateStr];
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    // 모바일 전용 고정 헤더
    const renderStickyHeader = () => {
        return (
            <div className="th-dynamic-sticky-header">
                <div className="header-title" style={{ margin: 0, fontSize: '1.1rem', color: 'white', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => navigate(-1)}>
                    <ChevronLeft size={20} color="white" />
                    이체 내역
                </div>
                <div className="th-header-actions">
                    <button className="icon-btn-sm th-card-icon-btn"><Bell size={20} /></button>
                    <button className="icon-btn-sm th-card-icon-btn"><Menu size={20} /></button>
                </div>
            </div>
        );
    };

    return (
        <div className="transfer-history-container">
            {/* Desktop Header */}
            <header className="detail-header th-desktop-only-flex">
                <div className="th-header-back" onClick={() => navigate(-1)}>
                    <ChevronLeft size={20} />
                    <span>뒤로</span>
                </div>
                <div className="th-header-actions">
                    <button className="icon-btn-sm"><Bell size={20} /></button>
                    <button className="icon-btn-sm"><Menu size={20} /></button>
                </div>
            </header>

            {/* Mobile Sticky Header */}
            <div className="th-mobile-only">
                {renderStickyHeader()}
            </div>

            <div className="th-page-layout-wrapper">
                <aside className="th-sidebar-content">
                    {/* Summary Card for Mobile & Account Card for Desktop */}
                    <section className="th-summary-card">
                        <div className="th-desktop-only">
                            <div className="th-card-wrapper">
                                {/* TOP: 은행명 + 계좌번호 */}
                                <div className="th-card-top-group">
                                    <div className="th-card-bank">{accountInfo.bank}</div>
                                    <div className="th-card-account-number">{accountInfo.number}</div>
                                </div>

                                {/* BOTTOM: 총 이체 + 금액 + 잔액 */}
                                <div className="th-card-bottom-group">
                                    <div className="th-card-period-label">{currentYear}년 {currentMonth}월 총 이체 금액</div>
                                    <div className="th-card-balance">₩ {totalOutAmount}</div>
                                    <div className="th-card-balance-label">통장 잔액: ₩ {accountInfo.balance}</div>
                                </div>

                                <img src={cardImg} alt="" className="th-card-deco" />
                            </div>
                        </div>

                        {/* Mobile Summary Info */}
                        <div className="th-mobile-only">
                            <div className="th-card-top-info">
                                <div className="th-card-title-area">
                                    <div className="th-card-header-group">
                                        <div className="th-group-name">{accountInfo.bank}</div>
                                        <div className="th-card-account-number" style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.85rem' }}>{accountInfo.number}</div>
                                    </div>
                                </div>
                            </div>
                            <div className="th-summary-title">{currentYear}년 {currentMonth}월 총 이체 금액</div>
                            <div className="th-summary-amount">
                                <span>₩ </span>{totalOutAmount}
                            </div>
                            <div className="th-summary-balance">
                                통장 잔고: ₩ {accountInfo.balance}
                            </div>
                            <img src={cardImg} alt="Character" className="th-card-char-illustration" />
                        </div>
                    </section>

                    {/* Calendar */}
                    <section className="th-spending-calendar">
                        <div className="th-calendar-header">
                            <div className="th-month-selector">
                                <button onClick={handlePrevMonth} className="icon-btn-sm">
                                    <ChevronLeft size={16} color="#AAA" />
                                </button>
                                <div className="th-picker-container">
                                    <div className="th-year-picker-wrap" ref={yearPickerRef}>
                                        <span className="th-calendar-year-label" onClick={() => { setIsYearPickerOpen(!isYearPickerOpen); setIsMonthPickerOpen(false); }}>
                                            {currentYear}년
                                        </span>
                                        {isYearPickerOpen && (
                                            <div className="th-picker-dropdown">
                                                {Array.from({ length: 26 }, (_, i) => currentYear - 20 + i).map(y => (
                                                    <div key={y} className={`th-picker-item ${currentYear === y ? 'active' : ''}`}
                                                        onClick={() => { setCurrentYear(y); setIsYearPickerOpen(false); }}>
                                                        {y}년
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div className="th-month-picker-wrap" ref={monthPickerRef}>
                                        <span className="th-calendar-month-label" onClick={() => { setIsMonthPickerOpen(!isMonthPickerOpen); setIsYearPickerOpen(false); }}>
                                            {currentMonth}월
                                        </span>
                                        {isMonthPickerOpen && (
                                            <div className="th-picker-dropdown">
                                                {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                                                    <div key={m} className={`th-picker-item ${currentMonth === m ? 'active' : ''}`}
                                                        onClick={() => { setCurrentMonth(m); setIsMonthPickerOpen(false); }}>
                                                        {m}월
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <button onClick={handleNextMonth} className="icon-btn-sm">
                                    <ChevronRight size={16} color="#AAA" />
                                </button>
                            </div>
                        </div>
                        <div className="th-calendar-grid">
                            {weekLabels.map(l => <div key={l} className="th-grid-label">{l}</div>)}
                            {emptyStartDays.map((_, i) => <div key={`e-${i}`} className="th-grid-empty" />)}
                            {calendarDays.map((day, idx) => (
                                <div
                                    key={idx}
                                    className={`th-grid-day-item ${day.isToday ? 'today' : ''} ${day.has ? 'has-expense' : ''} ${selectedDate === day.date ? 'selected' : ''} ${!day.has ? 'disabled' : ''}`}
                                    onClick={() => {
                                        if (!day.has) return;
                                        setSelectedDate(day.date);
                                        if (day.dateStr) scrollToDate(day.dateStr);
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

                {/* Main list */}
                <main className="th-main-content">
                    <div className="th-transaction-filters">
                        <div className="th-type-selector-wrap" ref={typePickerRef}>
                            <div className="th-type-selector-header" onClick={() => setIsTypeDropdownOpen(!isTypeDropdownOpen)}>
                                <span>{transactionType}</span>
                                <ChevronDown size={16} className={isTypeDropdownOpen ? 'rotate' : ''} />
                            </div>
                            {isTypeDropdownOpen && (
                                <div className="th-picker-dropdown">
                                    {['전체', '입금', '출금'].map(type => (
                                        <div key={type}
                                            className={`th-picker-item ${transactionType === type ? 'active' : ''}`}
                                            onClick={() => { setTransactionType(type); setIsTypeDropdownOpen(false); }}>
                                            {type}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <section className="th-transfer-list">
                        {displayedGroups.map(group => (
                            <div key={group.date} className="th-transfer-group" ref={el => groupRefs.current[group.date] = el}>
                                <div className="th-group-date">{group.date}</div>
                                {group.items.map(item => (
                                    <div key={item.id} className="th-item-card-wrapper">
                                        <div className="th-item-item">
                                            <div className={`th-icon-box ${item.type === 'in' ? 'deposit' : 'etc'}`}>
                                                {item.type === 'in'
                                                    ? <ArrowDownLeft size={20} />
                                                    : <ArrowUpRight size={20} />}
                                            </div>
                                            <div className="th-item-info">
                                                <div className="th-item-name">{item.name}</div>
                                                <div className="th-item-date">{item.time}</div>
                                            </div>
                                            <div className="th-item-amount-col">
                                                <div className={`th-item-amount ${item.type === 'in' ? 'deposit' : ''}`}>
                                                    <span>{item.type === 'in' ? '+' : '-'} ₩ </span>{item.amount}
                                                </div>
                                                <div className="th-item-after-balance">잔액 ₩ {item.balance}</div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ))}

                        {visibleGroupsCount < filteredTransfers.length && (
                            <div className="th-load-more-sentinel" ref={loadMoreRef}>
                                {isLoadingMore && (
                                    <div className="th-infinite-scroll-dots">
                                        <span></span><span></span><span></span>
                                    </div>
                                )}
                            </div>
                        )}

                        {filteredTransfers.length === 0 && (
                            <div className="th-empty-state">이체 내역이 없습니다.</div>
                        )}
                    </section>
                </main>
            </div>
        </div>
    );
};

export default TransferHistoryPage;
