import React, { useEffect, useMemo, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { useAuth } from '../auth/useAuth';
import characterStanding from '../assets/character-standing.png';
import { getMeetingDashboard } from '../api/dashboard';
import { getMeetingFees } from '../api/fees';
import { formatMoney, formatNumber } from '../lib/formatters';
import { useMeetingQueryParam } from '../hooks/useMeetingQueryParam';
import './BillingStatusPage.css';

function isPaidStatus(status) {
    return status === 'COMPLETED';
}

function isRescuedStatus(status) {
    return status === 'RESCUED';
}

function isResolvedStatus(status) {
    return isPaidStatus(status) || isRescuedStatus(status);
}

function getStatusLabel(status) {
    switch (status) {
        case 'COMPLETED':
            return '납부 완료';
        case 'RESCUED':
            return '구제';
        case 'PROCESSING':
            return '처리 중';
        default:
            return '미납';
    }
}

function getStatusChipClass(status) {
    if (status === 'COMPLETED') return 'status-chip paid';
    if (status === 'RESCUED') return 'status-chip rescued';
    return 'status-chip unpaid';
}

function formatDueDate(dueDateStr) {
    if (!dueDateStr) return null;
    const due = new Date(`${dueDateStr}T00:00:00`);
    if (isNaN(due.getTime())) return dueDateStr;
    const y = due.getFullYear();
    const m = due.getMonth() + 1;
    const d = due.getDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
    const label = `${y}년 ${m}월 ${d}일`;
    if (diff < 0) return { label, badge: `D+${Math.abs(diff)}`, overdue: true };
    if (diff === 0) return { label, badge: 'D-Day', overdue: false };
    return { label, badge: `D-${diff}`, overdue: false };
}

const BillingStatusPage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const {
        meetings,
        selectedMeeting,
        selectedMeetingId,
        setSelectedMeetingId,
        isLoading: isLoadingMeetings,
        errorMessage: meetingError
    } = useMeetingQueryParam();

    const [currentYear, setCurrentYear] = useState(() => new Date().getFullYear());
    const [currentMonth, setCurrentMonth] = useState(() => new Date().getMonth() + 1);
    const [dashboard, setDashboard] = useState(null);
    const [fees, setFees] = useState([]);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });
    const selectRefMobile = useRef(null);
    const selectRefDesktop = useRef(null);
    const dropdownRef = useRef(null);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [filterTab, setFilterTab] = useState('ALL');
    const [expandedFees, setExpandedFees] = useState({});

    // 대시보드 데이터 로드
    useEffect(() => {
        setDashboard(null);
        setFees([]);

        if (!selectedMeetingId) {
            return;
        }

        let isMounted = true;

        async function loadBillingData() {
            setIsLoading(true);
            setErrorMessage('');

            try {
                const [dashboardResponse, feesResponse] = await Promise.all([
                    getMeetingDashboard(selectedMeetingId),
                    getMeetingFees(selectedMeetingId),
                ]);

                if (!isMounted) return;

                setDashboard(dashboardResponse ?? null);
                setFees(Array.isArray(feesResponse) ? feesResponse : []);
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '납부 현황을 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) setIsLoading(false);
            }
        }

        loadBillingData();

        return () => { isMounted = false; };
    }, [currentMonth, currentYear, selectedMeetingId]);


    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                isDropdownOpen &&
                selectRefMobile.current && !selectRefMobile.current.contains(event.target) &&
                selectRefDesktop.current && !selectRefDesktop.current.contains(event.target) &&
                dropdownRef.current && !dropdownRef.current.contains(event.target)
            ) {
                setIsDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isDropdownOpen]);

    const groupedFees = useMemo(() => {
        const groups = {};

        const isDateInCurrentPeriod = (dateStr) => {
            if (!dateStr) return false;
            // YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss
            const parts = dateStr.split('-');
            if (parts.length < 2) return false;
            const y = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10);
            return y === Number(currentYear) && m === Number(currentMonth);
        };

        fees.forEach((fee) => {
            // 정산일(createdAt) 혹은 마감일(dueDate) 중 하나라도 해당 달에 포함되어야 함
            const createdMatch = isDateInCurrentPeriod(fee.feeEventCreatedAt);
            const dueMatch = isDateInCurrentPeriod(fee.feeEventDueDate);

            if (!createdMatch && !dueMatch) {
                return;
            }

            const id = fee.feeEventId;
            if (!groups[id]) {
                groups[id] = {
                    id,
                    title: fee.feeEventTitle || '정산 항목',
                    type: fee.feeEventType,
                    dueDate: fee.feeEventDueDate,
                    totalAmount: fee.feeEventTotalAmount, // Capture the original total from backend
                    members: [],
                };
            }
            groups[id].members.push(fee);
        });
        return Object.values(groups);
    }, [fees, currentYear, currentMonth]);

    const filteredGroups = useMemo(() => {
        let groups = groupedFees;
        if (filterTab === 'REGULAR') groups = groupedFees.filter((g) => g.type === 'REGULAR');
        else if (filterTab === 'ALWAYS') groups = groupedFees.filter((g) => g.type === 'EQUAL');
        else if (filterTab === 'RANDOM') groups = groupedFees.filter((g) => g.type === 'RANDOM' || g.type === 'RESCUE');

        return [...groups].sort((a, b) => {
            // 1) 모든 멤버 처리가 끝난 그룹은 아래로
            const aAllResolved = a.members.length > 0 && a.members.every((m) => isResolvedStatus(m.status));
            const bAllResolved = b.members.length > 0 && b.members.every((m) => isResolvedStatus(m.status));
            if (aAllResolved !== bAllResolved) return aAllResolved ? 1 : -1;

            // 2) 마감일 빠른 순 (없으면 맨 뒤)
            const aDate = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
            const bDate = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
            return aDate - bDate;
        });
    }, [groupedFees, filterTab]);

    const currentMonthFees = useMemo(() => {
        const isDateInCurrentPeriod = (dateStr) => {
            if (!dateStr) return false;
            const parts = dateStr.split('-');
            if (parts.length < 2) return false;
            const y = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10);
            return y === Number(currentYear) && m === Number(currentMonth);
        };

        return fees.filter(fee =>
            isDateInCurrentPeriod(fee.feeEventCreatedAt) ||
            isDateInCurrentPeriod(fee.feeEventDueDate)
        );
    }, [fees, currentYear, currentMonth]);

    const paidMemberCount = currentMonthFees.filter((fee) => isPaidStatus(fee.status)).length;
    const rescuedMemberCount = currentMonthFees.filter((fee) => isRescuedStatus(fee.status)).length;
    const resolvedMemberCount = currentMonthFees.filter((fee) => isResolvedStatus(fee.status)).length;
    const totalFeeAmount = useMemo(
        () => currentMonthFees.reduce((sum, fee) => sum + Number(fee.amount || 0), 0),
        [currentMonthFees],
    );
    const paidFeeAmount = useMemo(
        () => currentMonthFees.filter(fee => isPaidStatus(fee.status)).reduce((sum, fee) => sum + Number(fee.amount || 0), 0),
        [currentMonthFees],
    );
    const progressRate = currentMonthFees.length > 0
        ? Math.round((resolvedMemberCount / currentMonthFees.length) * 100)
        : 0;
    const monthYearTitle = `${currentYear}년 ${currentMonth}월`;

    const shiftMonth = (offset) => {
        const nextDate = new Date(currentYear, currentMonth - 1 + offset, 1);
        setCurrentYear(nextDate.getFullYear());
        setCurrentMonth(nextDate.getMonth() + 1);
    };

    const toggleExpand = (id, type) => {
        setExpandedFees(prev => ({
            ...prev,
            [`${id}-${type}`]: !prev[`${id}-${type}`]
        }));
    };

    const getBadgeClass = (type) => {
        switch (type) {
            case 'REGULAR': return 'billing-type-badge billing-type-regular';
            case 'EQUAL': return 'billing-type-badge billing-type-always';
            case 'RESCUE':
            case 'RANDOM': return 'billing-type-badge billing-type-event';
            default: return 'billing-type-badge';
        }
    };

    const getTypeName = (type) => {
        switch (type) {
            case 'REGULAR': return '정기';
            case 'EQUAL': return '상시';
            case 'RESCUE':
            case 'RANDOM': return '랜덤';
            default: return '기타';
        }
    };

    const renderMeetingName = (fontSize) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: `${fontSize}px`, fontWeight: 800 }}>{selectedMeeting?.title || '모임 미선택'}</span>
            <ChevronDown 
                size={fontSize + 2} 
                className={`header-title-icon ${isDropdownOpen ? 'rotate-180' : ''}`}
                color="white"
            />
        </div>
    );

    const renderMeetingSelector = (ref) => (
        <div
            ref={ref}
            className="header-title header-title-dropdown cursor-pointer"
            style={{ margin: 0, color: 'white', textShadow: '0 2px 4px rgba(0,0,0,0.1)', position: 'relative' }}
            onClick={(e) => {
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                setDropdownPos({
                    top: rect.bottom + window.scrollY,
                    left: rect.left + window.scrollX,
                    width: rect.width,
                });
                setIsDropdownOpen(prev => !prev);
            }}
        >
            {renderMeetingName(24)}
        </div>
    );

    return (
        <div className="billing-status-page" style={{ minHeight: '100vh' }} key={selectedMeetingId}>
            <div className="billing-dynamic-sticky-header visible">
                <div
                    ref={selectRefMobile}
                    className="billing-sticky-title header-title-dropdown"
                    onClick={(e) => {
                        e.stopPropagation();
                        const rect = e.currentTarget.getBoundingClientRect();
                        setDropdownPos({
                            top: rect.bottom + window.scrollY,
                            left: rect.left + window.scrollX,
                            width: rect.width,
                        });
                        setIsDropdownOpen(prev => !prev);
                    }}
                >
                    {renderMeetingName(18)}
                </div>
                <div className="header-actions">
                    <NotificationDropdown iconColor="white" />
                    <GroupContextMenu
                        iconColor="white"
                        groupId={selectedMeetingId}
                        groupName={selectedMeeting?.title || ''}
                    />
                </div>
            </div>

            <header className="billing-page-actions desktop-only-flex">
                <div style={{ flex: 1 }}></div>
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu
                        groupId={selectedMeetingId}
                        groupName={selectedMeeting?.title || ''}
                    />
                </div>
            </header>

            {(meetingError || errorMessage) && (
                <Card className="billing-status-inline-message" role="alert">
                    {meetingError || errorMessage}
                </Card>
            )}

            {isLoadingMeetings ? (
                <Card className="billing-status-inline-message">모임 목록을 불러오는 중입니다.</Card>
            ) : meetings.length === 0 ? (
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
            ) : (
                <div className="billing-content-wrapper">
                    <section className="dashboard-main-card">
                        <div className="billing-hero-top">
                            <div className="billing-top-title">
                                <div className="billing-hero-group-select-wrap desktop-only">
                                    {renderMeetingSelector(selectRefDesktop)}
                                </div>

                                <div className="billing-month-switch">
                                    <button className="billing-month-btn" type="button" onClick={() => shiftMonth(-1)}>
                                        <ChevronLeft size={16} />
                                    </button>
                                    <span className="billing-month-label">{monthYearTitle}</span>
                                    <button className="billing-month-btn" type="button" onClick={() => shiftMonth(1)}>
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="balance-info">
                            <div className="balance-label">이번 달 회비 현황</div>
                            <div className="balance-amount">
                                {formatNumber(paidFeeAmount)}
                                <span style={{ fontSize: '0.65em', opacity: 0.8, marginLeft: '10px', fontWeight: 600 }}>
                                    / {formatNumber(totalFeeAmount)}
                                </span>
                            </div>
                            <div className="billing-monthly-summary-row">
                                <div className="monthly-fee">
                                    총 {groupedFees.length}개 항목 · 납부 {paidMemberCount}/{currentMonthFees.length}명
                                    {rescuedMemberCount > 0 ? ` · 구제 ${rescuedMemberCount}명` : ''}
                                </div>
                                <p className="billing-hero-progress-text">
                                    전체 {progressRate}% 완료
                                </p>
                            </div>
                            <div className="billing-progress-track">
                                <div className="billing-progress-fill" style={{ width: `${progressRate}%` }} />
                            </div>
                        </div>

                        <div className="card-illustration" aria-hidden="true">
                            <img className="character-standing" src={characterStanding} alt="" />
                        </div>
                    </section>

                    <div className="billing-scrollable-widgets-wrapper">
                        <div className="billing-filter-section">
                            <div className="billing-filter-chips">
                                <button className={filterTab === 'ALL' ? 'active' : ''} onClick={() => setFilterTab('ALL')}>
                                    전체 <strong>{groupedFees.length}</strong>
                                </button>
                                <button className={filterTab === 'REGULAR' ? 'active' : ''} onClick={() => setFilterTab('REGULAR')}>
                                    정기 <strong>{groupedFees.filter(g => g.type === 'REGULAR').length}</strong>
                                </button>
                                <button className={filterTab === 'ALWAYS' ? 'active' : ''} onClick={() => setFilterTab('ALWAYS')}>
                                    상시 <strong>{groupedFees.filter(g => g.type === 'EQUAL').length}</strong>
                                </button>
                                <button className={filterTab === 'RANDOM' ? 'active' : ''} onClick={() => setFilterTab('RANDOM')}>
                                    랜덤 <strong>{groupedFees.filter(g => g.type === 'RANDOM' || g.type === 'RESCUE').length}</strong>
                                </button>
                            </div>
                            <Button
                                size="sm"
                                className="billing-create-settlement-btn"
                                onClick={() => navigate(`/groups/${selectedMeetingId}/split`)}
                            >
                                <Plus size={18} /> <span className="billing-create-btn-text">정산 만들기</span>
                            </Button>
                        </div>

                        <section className="billing-charges-list">
                            {isLoading ? (
                                <div className="billing-empty-inline-item">납부 현황을 불러오는 중입니다.</div>
                            ) : filteredGroups.length === 0 ? (
                                <div className="billing-empty-inline-item">등록된 회비 현황이 없습니다.</div>
                            ) : (
                                filteredGroups.map((group) => {
                                    const groupPaidCount = group.members.filter(m => isPaidStatus(m.status)).length;
                                    const groupRescuedCount = group.members.filter(m => isRescuedStatus(m.status)).length;
                                    const groupTotalCount = group.members.length;
                                    const groupResolvedCount = group.members.filter(m => isResolvedStatus(m.status)).length;
                                    const groupProgress = groupTotalCount > 0 ? Math.round((groupResolvedCount / groupTotalCount) * 100) : 0;
                                    // Use original total amount if available, fallback to manual sum
                                    const groupTotalAmount = group.totalAmount || group.members.reduce((sum, m) => sum + Number(m.amount), 0);

                                    return (
                                        <Card key={group.id} className="billing-charge-card">
                                            <div className="billing-charge-top-row">
                                                <span className={getBadgeClass(group.type)}>{getTypeName(group.type)}</span>
                                                <h3>{group.title}</h3>
                                                {(() => {
                                                    const due = formatDueDate(group.dueDate);
                                                    if (!due) return <span className="billing-charge-due">마감일 미정</span>;
                                                    return (
                                                        <span className="billing-charge-due" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                            {due.label}
                                                            <span style={{
                                                                fontSize: '0.7rem',
                                                                fontWeight: 700,
                                                                padding: '1px 6px',
                                                                borderRadius: '99px',
                                                                background: due.overdue ? '#ff4d4f22' : '#e8f5e9',
                                                                color: due.overdue ? '#ff4d4f' : '#2A8C57',
                                                            }}>
                                                                {due.badge}
                                                            </span>
                                                        </span>
                                                    );
                                                })()}
                                            </div>

                                            <div className="billing-charge-stats">
                                                <div className="billing-stat-item">
                                                    <p>대상 인원</p>
                                                    <strong>{groupTotalCount}명</strong>
                                                </div>
                                                <div className="billing-stat-item">
                                                    <p>납부 인원</p>
                                                    <strong>{groupPaidCount}명</strong>
                                                </div>
                                                <div className="billing-stat-item">
                                                    <p>구제 인원</p>
                                                    <strong>{groupRescuedCount}명</strong>
                                                </div>
                                                <div className="billing-stat-item">
                                                    <p>총 회비 금액</p>
                                                    <strong>{formatMoney(groupTotalAmount)}</strong>
                                                </div>
                                            </div>

                                            <div className="billing-charge-progress-wrap">
                                                <div className="billing-charge-progress-head">
                                                    <span>납부율</span>
                                                    <span>{groupProgress}%</span>
                                                </div>
                                                <div className="billing-charge-progress-track">
                                                    <div
                                                        className="billing-charge-progress-fill"
                                                        style={{ width: `${groupProgress}%` }}
                                                    />
                                                </div>
                                            </div>

                                            <button
                                                className="billing-member-expand-btn"
                                                onClick={() => toggleExpand(group.id, 'members')}
                                            >
                                                납부 현황 {expandedFees[`${group.id}-members`] ? '닫기' : '열기'} · {groupTotalCount}명
                                            </button>

                                            {expandedFees[`${group.id}-members`] && (
                                                <ul className="billing-charge-members">
                                                    {group.members.map((fee, idx) => (
                                                        <li key={`${fee.userName}-${idx}`} className="billing-charge-member-item">
                                                            <div className="billing-charge-member-main">
                                                                <p className="billing-charge-member-name">
                                                                    {fee.userName}
                                                                    {user?.userId && (String(fee.memberId) === String(user?.userId) || String(fee.userId) === String(user?.userId)) && (
                                                                        <span className="me-badge" style={{
                                                                            marginLeft: '6px',
                                                                            fontSize: '0.65rem',
                                                                            padding: '1px 5px',
                                                                            background: '#E8F5E9',
                                                                            color: '#2A8C57',
                                                                            borderRadius: '4px',
                                                                            fontWeight: 700
                                                                        }}>나</span>
                                                                    )}
                                                                </p>
                                                                <p className="billing-charge-member-status">
                                                                    청구 금액 {formatMoney(fee.amount)}
                                                                </p>
                                                            </div>
                                                            <div className="billing-charge-member-actions">
                                                                {fee.status !== 'COMPLETED' && fee.status !== 'RESCUED' && user?.userId && (String(fee.memberId) === String(user?.userId) || String(fee.userId) === String(user?.userId)) ? (
                                                                    <Button
                                                                        type="button"
                                                                        size="sm"
                                                                        onClick={() => navigate('/profile/transfer', {
                                                                            state: {
                                                                                settlementInfo: fee,
                                                                                meetingId: selectedMeetingId,
                                                                                meetingAccountNo: dashboard?.meetingSummary?.accountNo || selectedMeeting?.accountNo,
                                                                                meetingTitle: dashboard?.meetingSummary?.title || selectedMeeting?.title
                                                                            }
                                                                        })}
                                                                    >
                                                                        납부
                                                                    </Button>
                                                                ) : (
                                                                    <span className={getStatusChipClass(fee.status)}>
                                                                        {getStatusLabel(fee.status)}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </Card>
                                    );
                                })
                            )}
                        </section>
                    </div>
                </div>
            )}
            {isDropdownOpen && createPortal(
                // eslint-disable-next-line react/jsx-no-useless-fragment
                <div ref={dropdownRef} className="meeting-dropdown animate-fade-in" style={{
                    position: 'absolute',
                    top: dropdownPos.top + 10,
                    left: dropdownPos.left,
                    backgroundColor: 'white',
                    borderRadius: '12px',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
                    zIndex: 99999,
                    minWidth: '220px',
                    color: '#333',
                    overflow: 'hidden',
                    padding: '8px 0'
                }}>
                    <div style={{
                        maxHeight: '260px',
                        overflowY: 'auto',
                        display: 'flex',
                        flexDirection: 'column'
                    }}>
                        {meetings.length === 0 ? (
                            <div style={{ padding: '12px 20px', fontSize: '0.875rem', color: '#999', textAlign: 'center' }}>모임이 없습니다.</div>
                        ) : meetings.map((m, idx) => (
                            <div
                                key={m.meetingId || m.id}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsDropdownOpen(false);
                                    setSelectedMeetingId(m.meetingId || m.id);
                                }}
                                style={{
                                    padding: '14px 20px',
                                    fontSize: '1rem',
                                    borderBottom: idx === meetings.length - 1 ? 'none' : '1px solid #f0f0f0',
                                    cursor: 'pointer',
                                    fontWeight: String(m.meetingId || m.id) === String(selectedMeetingId) ? '800' : '500',
                                    color: String(m.meetingId || m.id) === String(selectedMeetingId) ? '#2A8C57' : '#333',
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

export default BillingStatusPage;
