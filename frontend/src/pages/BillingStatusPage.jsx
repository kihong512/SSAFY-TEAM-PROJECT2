import React, { useEffect, useMemo, useState } from 'react';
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
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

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

    const totalMemberCount = dashboard?.feeStatus?.totalMemberCount ?? fees.length;
    const paidMemberCount = dashboard?.feeStatus?.paidMemberCount ?? fees.filter((fee) => fee.status === 'COMPLETED').length;
    const unpaidMemberCount = Math.max(totalMemberCount - paidMemberCount, 0);
    const totalFeeAmount = useMemo(
        () => fees.reduce((sum, fee) => sum + Number(fee.amount || 0), 0),
        [fees],
    );
    const progressRate = totalMemberCount > 0
        ? Math.round((paidMemberCount / totalMemberCount) * 100)
        : 0;
    const monthYearTitle = `${currentYear}년 ${currentMonth}월`;

    const shiftMonth = (offset) => {
        const nextDate = new Date(currentYear, currentMonth - 1 + offset, 1);
        setCurrentYear(nextDate.getFullYear());
        setCurrentMonth(nextDate.getMonth() + 1);
    };

    return (
        <div className="billing-status-page">
            <div className="billing-dynamic-sticky-header">
                <div className="billing-sticky-title">
                    {selectedMeeting?.title || '모임 미선택'}
                    <ChevronDown size={20} />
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
                                    <select
                                        value={selectedMeetingId || ''}
                                        onChange={(event) => setSelectedMeetingId(event.target.value)}
                                        className="billing-group-title-select"
                                    >
                                        {meetings.map((meeting) => (
                                            <option key={meeting.meetingId} value={meeting.meetingId}>
                                                {meeting.title}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="billing-hero-caret" aria-hidden="true">
                                        <ChevronDown size={14} />
                                    </span>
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
                                    납부 {paidMemberCount}명 · 미납 {unpaidMemberCount}명
                                </div>
                                <p className="billing-hero-progress-text">
                                    {progressRate}% 완료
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
                        <section className="billing-charges-list">
                            <Card className="billing-charge-card">
                                <div className="billing-charge-top-row">
                                    <span className="billing-type-badge billing-type-regular">회비</span>
                                    <h3>멤버별 납부 현황</h3>
                                    <span className="billing-charge-due">
                                        모임 잔액 {formatMoney(dashboard?.meetingSummary?.balance)}
                                    </span>
                                </div>

                                <div className="billing-charge-stats">
                                    <div className="billing-stat-item">
                                        <p>전체 인원</p>
                                        <strong>{totalMemberCount}명</strong>
                                    </div>
                                    <div className="billing-stat-item">
                                        <p>납부 완료</p>
                                        <strong>{paidMemberCount}명</strong>
                                    </div>
                                    <div className="billing-stat-item">
                                        <p>미납 인원</p>
                                        <strong>{unpaidMemberCount}명</strong>
                                    </div>
                                    <div className="billing-stat-item">
                                        <p>총 회비 금액</p>
                                        <strong>{formatMoney(totalFeeAmount)}</strong>
                                    </div>
                                </div>

                                <div className="billing-charge-progress-wrap">
                                    <div className="billing-charge-progress-head">
                                        <span>납부율</span>
                                        <span>{progressRate}%</span>
                                    </div>
                                    <div className="billing-charge-progress-track">
                                        <div
                                            className="billing-charge-progress-fill"
                                            style={{ width: `${progressRate}%` }}
                                        />
                                    </div>
                                </div>

                                <div className="billing-inline-actions">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => navigate(`/groups/${selectedMeetingId}/split`)}
                                        disabled={!selectedMeetingId}
                                    >
                                        정산 만들기
                                    </Button>
                                </div>

                                {isLoading ? (
                                    <div className="billing-empty-inline-item">납부 현황을 불러오는 중입니다.</div>
                                ) : fees.length === 0 ? (
                                    <div className="billing-empty-inline-item">등록된 회비 현황이 없습니다.</div>
                                ) : (
                                    <ul className="billing-charge-members">
                                        {fees.map((fee, index) => (
                                            <li key={`${fee.userName}-${index}`} className="billing-charge-member-item">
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
                        </section>
                    </div>
                </div>
            )}
        </div>
    );
};

export default BillingStatusPage;
