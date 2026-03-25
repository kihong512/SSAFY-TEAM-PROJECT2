import React, { useEffect, useMemo, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import characterStanding from '../assets/character-standing.png';
import { getMeetingDashboard } from '../api/dashboard';
import { getMeetingFees } from '../api/fees';
import { useMeetingQueryParam } from '../hooks/useMeetingQueryParam';
import { formatMoney, formatNumber } from '../lib/formatters';
import './BillingStatusPage.css';

function getStatusLabel(status) {
    switch (status) {
    case 'COMPLETED':
        return '납부 완료';
    case 'PROCESSING':
        return '처리 중';
    default:
        return '미납';
    }
}

function getStatusChipClass(status) {
    return status === 'COMPLETED' ? 'status-chip paid' : 'status-chip unpaid';
}

const BillingStatusPage = () => {
    const navigate = useNavigate();
    const {
        meetings,
        isLoading: isLoadingMeetings,
        errorMessage: meetingError,
        selectedMeeting,
        selectedMeetingId,
        setSelectedMeetingId,
    } = useMeetingQueryParam('groupId');
    const [currentYear, setCurrentYear] = useState(() => new Date().getFullYear());
    const [currentMonth, setCurrentMonth] = useState(() => new Date().getMonth() + 1);
    const [dashboard, setDashboard] = useState(null);
    const [fees, setFees] = useState([]);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
    const selectRefMobile = useRef(null);
    const selectRefDesktop = useRef(null);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [filterTab, setFilterTab] = useState('ALL');
    const [expandedFees, setExpandedFees] = useState({});

    useEffect(() => {
        if (!selectedMeetingId) {
            setDashboard(null);
            setFees([]);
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

                if (!isMounted) {
                    return;
                }

                setDashboard(dashboardResponse ?? null);
                setFees(Array.isArray(feesResponse) ? feesResponse : []);
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '납부 현황을 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadBillingData();

        return () => {
            isMounted = false;
        };
    }, [currentMonth, currentYear, selectedMeetingId]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                isDropdownOpen &&
                selectRefMobile.current && !selectRefMobile.current.contains(event.target) &&
                selectRefDesktop.current && !selectRefDesktop.current.contains(event.target)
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
                    members: [],
                };
            }
            groups[id].members.push(fee);
        });
        return Object.values(groups);
    }, [fees, currentYear, currentMonth]);

    const filteredGroups = useMemo(() => {
        if (filterTab === 'ALL') return groupedFees;
        if (filterTab === 'REGULAR') return groupedFees.filter((g) => g.type === 'REGULAR');
        if (filterTab === 'ALWAYS') return groupedFees.filter((g) => g.type === 'EQUAL' || g.type === 'RESCUE');
        if (filterTab === 'RANDOM') return groupedFees.filter((g) => g.type === 'RANDOM');
        return groupedFees;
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

    const paidMemberCount = currentMonthFees.filter((fee) => fee.status === 'COMPLETED').length;
    const totalFeeAmount = useMemo(
        () => currentMonthFees.reduce((sum, fee) => sum + Number(fee.amount || 0), 0),
        [currentMonthFees],
    );
    const progressRate = currentMonthFees.length > 0
        ? Math.round((paidMemberCount / currentMonthFees.length) * 100)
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
        case 'EQUAL':
        case 'RESCUE': return 'billing-type-badge billing-type-always';
        case 'RANDOM': return 'billing-type-badge billing-type-event';
        default: return 'billing-type-badge';
        }
    };

    const getTypeName = (type) => {
        switch (type) {
        case 'REGULAR': return '정기';
        case 'EQUAL':
        case 'RESCUE': return '상시';
        case 'RANDOM': return '랜덤';
        default: return '기타';
        }
    };

    const renderMeetingSelector = (ref) => (
        <div
            ref={ref}
            className="group-select-trigger"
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
            <span className="group-select-text">
                {selectedMeeting?.title || '모임 미선택'}
            </span>
            <ChevronDown size={20} className={`group-select-icon ${isDropdownOpen ? 'rotate-180' : ''}`} />
        </div>
    );

    return (
        <div className="billing-status-page">
            <div className="billing-dynamic-sticky-header">
                <div className="billing-sticky-title">
                    <div className="billing-sticky-name">
                        {renderMeetingSelector(selectRefMobile)}
                    </div>
                </div>
                <div className="billing-sticky-actions">
                    <NotificationDropdown iconColor="white" />
                    <GroupContextMenu
                        groupId={selectedMeetingId}
                        groupName={selectedMeeting?.title || ''}
                    />
                </div>
            </div>

            <div className="billing-page-actions billing-desktop-only-flex">
                <NotificationDropdown />
                <GroupContextMenu
                    groupId={selectedMeetingId}
                    groupName={selectedMeeting?.title || ''}
                />
            </div>

            {(meetingError || errorMessage) && (
                <Card className="billing-status-inline-message" role="alert">
                    {meetingError || errorMessage}
                </Card>
            )}

            {isLoadingMeetings ? (
                <Card className="billing-status-inline-message">모임 목록을 불러오는 중입니다.</Card>
            ) : meetings.length === 0 ? (
                <Card className="billing-empty-card">
                    <h2>조회할 수 있는 모임이 없습니다.</h2>
                    <p>먼저 모임에 가입하거나 새 모임을 만들어 주세요.</p>
                </Card>
            ) : (
                <div className="billing-content-wrapper">
                    <section className="dashboard-main-card">
                        <div className="billing-hero-top">
                            <div className="billing-top-title">
                                <div className="billing-hero-group-select-wrap">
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
                            <div className="balance-amount">{formatNumber(totalFeeAmount)}</div>
                            <div className="billing-monthly-summary-row">
                                <div className="monthly-fee">
                                    총 {groupedFees.length}개 항목 · 납부 {paidMemberCount}/{currentMonthFees.length}명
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
                                    상시 <strong>{groupedFees.filter(g => g.type === 'EQUAL' || g.type === 'RESCUE').length}</strong>
                                </button>
                                <button className={filterTab === 'RANDOM' ? 'active' : ''} onClick={() => setFilterTab('RANDOM')}>
                                    랜덤 <strong>{groupedFees.filter(g => g.type === 'RANDOM').length}</strong>
                                </button>
                            </div>
                        </div>

                        <section className="billing-charges-list">
                            {isLoading ? (
                                <div className="billing-empty-inline-item">납부 현황을 불러오는 중입니다.</div>
                            ) : filteredGroups.length === 0 ? (
                                <div className="billing-empty-inline-item">등록된 회비 현황이 없습니다.</div>
                            ) : (
                                filteredGroups.map((group) => {
                                    const groupPaidCount = group.members.filter(m => m.status === 'COMPLETED').length;
                                    const groupTotalCount = group.members.length;
                                    const groupProgress = Math.round((groupPaidCount / groupTotalCount) * 100);
                                    const groupTotalAmount = group.members.reduce((sum, m) => sum + Number(m.amount), 0);
                                    const groupPaidAmount = group.members.filter(m => m.status === 'COMPLETED').reduce((sum, m) => sum + Number(m.amount), 0);

                                    return (
                                        <Card key={group.id} className="billing-charge-card">
                                            <div className="billing-charge-top-row">
                                                <span className={getBadgeClass(group.type)}>{getTypeName(group.type)}</span>
                                                <h3>{group.title}</h3>
                                                <span className="billing-charge-due">
                                                    마감일 {group.dueDate || '미정'}
                                                </span>
                                            </div>

                                            <div className="billing-charge-stats">
                                                <div className="billing-stat-item">
                                                    <p>이번 달 금액</p>
                                                    <strong>{formatMoney(groupTotalAmount)}</strong>
                                                </div>
                                                <div className="billing-stat-item">
                                                    <p>이 달 발생분</p>
                                                    <strong>{formatMoney(groupTotalAmount)}</strong>
                                                </div>
                                                <div className="billing-stat-item">
                                                    <p>납부율</p>
                                                    <strong>{groupProgress}%</strong>
                                                </div>
                                                <div className="billing-stat-item">
                                                    <p>대상 인원</p>
                                                    <strong>{groupTotalCount}명</strong>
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
                                                                <p className="billing-charge-member-name">{fee.userName}</p>
                                                                <p className="billing-charge-member-status">
                                                                    청구 금액 {formatMoney(fee.amount)}
                                                                </p>
                                                            </div>
                                                            <div className="billing-charge-member-actions">
                                                                {fee.status !== 'COMPLETED' ? (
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
                <div className="meeting-dropdown animate-fade-in" style={{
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
                                key={m.meetingId}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsDropdownOpen(false);
                                    setSelectedMeetingId(m.meetingId);
                                }}
                                style={{
                                    padding: '14px 20px',
                                    fontSize: '1rem',
                                    borderBottom: idx === meetings.length - 1 ? 'none' : '1px solid #f0f0f0',
                                    cursor: 'pointer',
                                    fontWeight: String(m.meetingId) === String(selectedMeetingId) ? '800' : '500',
                                    color: String(m.meetingId) === String(selectedMeetingId) ? '#2A8C57' : '#333',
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
