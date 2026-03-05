import React, { useState, useRef } from 'react';
import { ChevronDown, Utensils, Coffee, Car, Home, Receipt, Plus, ChevronRight, ChevronLeft, Ticket, ShoppingBag, Bed, Bell, Menu } from 'lucide-react';



import './ExpenseHistoryPage.css';
import charHeart from '../assets/char-heart.png';


const ExpenseHistoryPage = () => {
    const [activeCategory, setActiveCategory] = useState('전체');
    const [transactionType, setTransactionType] = useState('전체');
    const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
    const [isGroupDropdownOpen, setIsGroupDropdownOpen] = useState(false);
    const [activeGroup, setActiveGroup] = useState('한강 나들이 모임');
    const groupRefs = useRef({});

    const scrollToDate = (dateStr) => {
        const element = groupRefs.current[dateStr];
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };


    const categories = [
        { name: '전체', icon: null },
        { name: '식사', icon: <Utensils size={14} /> },
        { name: '카페', icon: <Coffee size={14} /> },
        { name: '교통', icon: <Car size={14} /> },
        { name: '숙소', icon: <Bed size={14} /> },
        { name: '관광', icon: <Ticket size={14} /> },
        { name: '쇼핑', icon: <ShoppingBag size={14} /> },
    ];




    const expenses = [
        {
            date: '4/21',
            items: [
                {
                    id: 1,
                    category: '카페',
                    name: '카밀라 파크',
                    time: '4/21',
                    amount: '32,800',
                    balance: '1,251,700',
                    isDeposit: false,
                    participants: [
                        'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
                        'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka',
                        'https://api.dicebear.com/7.x/avataaars/svg?seed=Aiden'
                    ],
                    detail: '정채교열이 똠럼',
                    subAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mimi'
                }
            ]
        },
        {
            date: '4/20',
            items: [
                {
                    id: 2,
                    category: '식사',
                    name: '강강술래',
                    time: '4/20',
                    amount: '78,000',
                    balance: '1,284,500',
                    isDeposit: false,
                    participants: [
                        'https://api.dicebear.com/7.x/avataaars/svg?seed=Max',
                        'https://api.dicebear.com/7.x/avataaars/svg?seed=Jack',
                        'https://api.dicebear.com/7.x/avataaars/svg?seed=Lilly'
                    ],
                    detail: '뤽먼호에서 저녁 식사',
                    subAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Oliver'
                }
            ]
        },
        {
            date: '4/19',
            items: [
                {
                    id: 5,
                    category: '기타',
                    name: '회비 입금',
                    time: '4/19',
                    amount: '50,000',
                    balance: '1,380,700',
                    isDeposit: true,
                    participants: [
                        'https://api.dicebear.com/7.x/avataaars/svg?seed=Jack'
                    ],
                    detail: '4월 정기 회비 입금',
                    subAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sasha'
                },
                {
                    id: 3,
                    category: '교통',
                    name: '연인역 택시',
                    time: '4/19',
                    amount: '18,200',
                    balance: '1,330,700',
                    isDeposit: false,
                    participants: [
                        'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
                        'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka'
                    ],
                    detail: '역에서 숙소까지 이동',
                    subAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aiden'
                },
                {
                    id: 4,
                    category: '식사',
                    name: '편의점 마트',
                    time: '4/19',
                    amount: '32,000',
                    balance: '1,312,500',
                    isDeposit: false,
                    participants: [
                        'https://api.dicebear.com/7.x/avataaars/svg?seed=Max',
                        'https://api.dicebear.com/7.x/avataaars/svg?seed=Jack'
                    ],
                    detail: '야식 및 음료 구매',
                    subAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Lilly'
                }
            ]
        }
    ];

    const filteredExpenses = expenses.map(group => ({
        ...group,
        items: group.items.filter(item => {
            const categoryMatch = activeCategory === '전체' || item.category === activeCategory;
            const typeMatch = transactionType === '전체' ||
                (transactionType === '입금' && (item.isDeposit || false)) ||
                (transactionType === '출금' && !(item.isDeposit || false));
            return categoryMatch && typeMatch;
        })
    })).filter(group => group.items.length > 0);

    const selectTransactionType = (type) => {
        setTransactionType(type);
        setIsTypeDropdownOpen(false);
    };

    const selectGroup = (groupName) => {
        setActiveGroup(groupName);
        setIsGroupDropdownOpen(false);
    };

    const calendarDays = [
        { date: 1, hasExpense: false }, { date: 2, hasExpense: true, expense: '8k' }, { date: 3, hasExpense: false },
        { date: 4, hasExpense: false }, { date: 5, hasExpense: true, expense: '15k' }, { date: 6, hasExpense: false },
        { date: 7, hasExpense: false }, { date: 8, hasExpense: false }, { date: 9, hasExpense: true, expense: '22k' },
        { date: 10, hasExpense: false }, { date: 11, hasExpense: true, income: '50k' }, { date: 12, hasExpense: false },
        { date: 13, hasExpense: true, expense: '4k' }, { date: 14, hasExpense: false }, { date: 15, hasExpense: false },
        { date: 16, hasExpense: true, expense: '12k', dateStr: '4/20' }, { date: 17, hasExpense: false },
        { date: 18, hasExpense: true, expense: '45k' }, { date: 19, hasExpense: true, expense: '32k', dateStr: '4/19' },
        { date: 20, hasExpense: true, expense: '78k', dateStr: '4/20' }, { date: 21, hasExpense: true, expense: '32k', income: '100k', isToday: true, dateStr: '4/21' },
        { date: 22, hasExpense: false }, { date: 23, hasExpense: false }, { date: 24, hasExpense: false },
        { date: 25, hasExpense: false }, { date: 26, hasExpense: false }, { date: 27, hasExpense: false },
        { date: 28, hasExpense: false }, { date: 29, hasExpense: false }, { date: 30, hasExpense: false },
    ];


    const weekLabels = ['일', '월', '화', '수', '목', '금', '토'];





    const getIcon = (category) => {
        switch (category) {
            case '식사': return <Utensils size={24} />;
            case '카페': return <Coffee size={24} />;
            case '교통': return <Car size={24} />;
            case '숙소': return <Bed size={24} />;
            case '관광': return <Ticket size={24} />;
            case '쇼핑': return <ShoppingBag size={24} />;
            default: return <Receipt size={24} />;
        }
    };



    const getIconClass = (category) => {
        switch (category) {
            case '카페': return 'cafe';
            case '식사': return 'meal';
            case '교통': return 'transport';
            case '숙소': return 'accommodation';
            case '관광': return 'tour';
            case '쇼핑': return 'shopping';
            default: return 'etc';
        }
    };


    const categoryDistribution = [
        { name: '식사', amount: '124,500', color: '#4A6D55', percentage: 33 },
        { name: '카페', amount: '32,800', color: '#F28C4B', percentage: 9 },
        { name: '교통', amount: '18,200', color: '#4285F4', percentage: 5 },
        { name: '숙소', amount: '150,000', color: '#9C27B0', percentage: 40 },
        { name: '기타', amount: '48,700', color: '#757575', percentage: 13 },
    ];

    return (
        <div className="expense-history-container">
            <header className="expense-header desktop-only-flex">
                <div className="header-left">
                </div>
                <div className="header-actions">
                    <Bell size={20} color="#1A1A1A" />
                    <Menu size={20} color="#1A1A1A" />
                </div>
            </header>

            <div className="page-layout-wrapper">
                <aside className="sidebar-content">
                    <section className="summary-card">
                        <div className="card-top-info">
                            <div className="card-title-area">
                                <div className="card-header-group">
                                    <div className="group-selector-header" onClick={() => setIsGroupDropdownOpen(!isGroupDropdownOpen)}>
                                        <span className="group-name">{activeGroup}</span>
                                        <ChevronDown size={20} className={isGroupDropdownOpen ? 'rotate' : ''} color="white" />
                                    </div>
                                    {isGroupDropdownOpen && (
                                        <div className="group-dropdown-menu">
                                            {['한강 나들이 모임', '동창회', '우리 가족'].map(name => (
                                                <div
                                                    key={name}
                                                    className={`group-dropdown-item ${activeGroup === name ? 'active' : ''}`}
                                                    onClick={() => selectGroup(name)}
                                                >
                                                    {name}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <span className="card-info-badge">다음 회비 납부 D-12</span>
                            </div>
                            {/* Mobile Only Actions in Card */}
                            <div className="card-top-actions mobile-only-flex">
                                <button className="icon-btn-sm card-icon-btn"><Bell size={20} /></button>
                                <button className="icon-btn-sm card-icon-btn"><Menu size={20} /></button>
                            </div>
                        </div>

                        <div className="summary-title">4월 총 소비</div>
                        <div className="summary-amount">
                            <span>₩</span>374,200
                        </div>
                        <div className="summary-balance">
                            통장 잔고: ₩1,284,500
                        </div>

                        <div className="category-filters">
                            {categories.map((cat) => (
                                <button
                                    key={cat.name}
                                    className={`category-pill ${activeCategory === cat.name ? 'active' : ''}`}
                                    onClick={() => setActiveCategory(cat.name)}
                                >
                                    {cat.icon}
                                    {cat.name}
                                </button>
                            ))}
                        </div>

                        <img src={charHeart} alt="Character" className="card-char-illustration" />
                    </section>

                    <section className="spending-calendar">
                        <div className="calendar-header">
                            <div className="month-selector">
                                <ChevronLeft size={16} color="#AAA" />
                                <span className="calendar-month">4월</span>
                                <ChevronRight size={16} color="#AAA" />
                            </div>
                        </div>
                        <div className="calendar-grid">
                            {weekLabels.map(label => (
                                <div key={label} className="grid-label">{label}</div>
                            ))}
                            {[null, null, null].map((_, i) => <div key={`empty-${i}`} className="grid-empty"></div>)}
                            {calendarDays.map((day, idx) => (
                                <div
                                    key={idx}
                                    className={`grid-day-item ${day.isToday ? 'today' : ''} ${day.hasExpense ? 'has-expense' : ''}`}
                                    onClick={() => day.dateStr && scrollToDate(day.dateStr)}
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
                            <div className="type-selector-header" onClick={() => setIsTypeDropdownOpen(!isTypeDropdownOpen)}>
                                <span>{transactionType}</span>
                                <ChevronDown size={16} className={isTypeDropdownOpen ? 'rotate' : ''} />
                            </div>
                            {isTypeDropdownOpen && (
                                <div className="type-dropdown-menu">
                                    {['전체', '입금', '출금'].map(type => (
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

                    <section className="expense-list">
                        {filteredExpenses.map((group) => (
                            <div
                                key={group.date}
                                className="expense-group"
                                ref={el => groupRefs.current[group.date] = el}
                            >
                                <div className="group-date">{group.date}</div>

                                {group.items.map((item) => (
                                    <div key={item.id} className="expense-item-wrapper">
                                        <div className="expense-item">
                                            <div className={`icon-box ${getIconClass(item.category)}`}>
                                                {getIcon(item.category)}
                                            </div>
                                            <div className="item-info">
                                                <div className="item-name">{item.name}</div>
                                                <div className="item-date">{item.time}</div>
                                            </div>
                                            <div className="participant-avatars">
                                                {item.participants.slice(0, 2).map((avatar, idx) => (
                                                    <img key={idx} src={avatar} alt="p" className="avatar" />
                                                ))}
                                                {item.participants.length > 2 && (
                                                    <div className="avatar-more">
                                                        +{item.participants.length - 2}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="item-amount-col">
                                                <div className={`item-amount ${item.isDeposit ? 'deposit' : ''}`}>
                                                    <span>₩</span>{item.amount}
                                                </div>
                                                <div className="item-after-balance">
                                                    잔액 ₩{item.balance}
                                                </div>
                                            </div>
                                        </div>

                                        {item.detail && (
                                            <div className="sub-row">
                                                <div className="sub-info">
                                                    <div className="detail-bullet">
                                                        <ChevronRight size={12} color="white" />
                                                    </div>
                                                    {item.detail}
                                                </div>
                                                <button className="memory-button">
                                                    추억새기기
                                                    <ChevronRight size={14} />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </section>
                </main>
            </div>

        </div>
    );
};

export default ExpenseHistoryPage;

