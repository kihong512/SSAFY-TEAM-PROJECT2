import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { getMeetingDashboard } from '../api/dashboard';
import { getMeetingFees } from '../api/fees';
import { useMeetingQueryParam } from '../hooks/useMeetingQueryParam';
import { formatMoney } from '../lib/formatters';

function getFeeStatusLabel(status) {
    switch (status) {
    case 'COMPLETED':
        return '납부 완료';
    case 'PROCESSING':
        return '처리 중';
    case 'PENDING':
        return '납부 대기';
    default:
        return status || '상태 없음';
    }
}

function getFeeStatusClassName(status) {
    switch (status) {
    case 'COMPLETED':
        return 'integration-chip';
    case 'PROCESSING':
        return 'integration-chip integration-chip--warning';
    default:
        return 'integration-chip integration-chip--muted';
    }
}

const BillingStatusPage = () => {
    const navigate = useNavigate();
    const {
        errorMessage: meetingError,
        isLoading: isLoadingMeetings,
        meetings,
        selectedMeeting,
        selectedMeetingId,
        setSelectedMeetingId,
    } = useMeetingQueryParam();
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

                if (isMounted) {
                    setDashboard(dashboardResponse ?? null);
                    setFees(Array.isArray(feesResponse) ? feesResponse : []);
                }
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
    }, [selectedMeetingId]);

    const paidCount = dashboard?.feeStatus?.paidMemberCount ?? 0;
    const totalCount = dashboard?.feeStatus?.totalMemberCount ?? fees.length;
    const pendingCount = Math.max(totalCount - paidCount, 0);
    const totalFeeAmount = useMemo(
        () => fees.reduce((sum, item) => sum + Number(item.amount || 0), 0),
        [fees],
    );

    return (
        <PageShell
            title="납부 현황"
            actions={(
                <>
                    <NotificationDropdown />
                    <GroupContextMenu groupId={selectedMeetingId} groupName={selectedMeeting?.title || ''} />
                </>
            )}
            hideBack
        >
            <div className="integration-stack">
                {(meetingError || errorMessage) && (
                    <div className="integration-error">{meetingError || errorMessage}</div>
                )}

                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div>
                            <h2 className="integration-card__title">조회 모임</h2>
                            <p className="integration-card__description">
                                `groupId` 쿼리스트링을 기준으로 모임을 고르고, 값이 없으면 첫 번째 모임으로 자동 보정합니다.
                            </p>
                        </div>
                    </div>

                    {isLoadingMeetings && <div className="integration-note">모임 목록을 불러오는 중입니다.</div>}

                    {!isLoadingMeetings && meetings.length === 0 && (
                        <div className="integration-empty">조회할 모임이 없습니다.</div>
                    )}

                    {!isLoadingMeetings && meetings.length > 0 && (
                        <div className="integration-field">
                            <label htmlFor="billingMeeting">모임 선택</label>
                            <select
                                id="billingMeeting"
                                value={selectedMeetingId || ''}
                                onChange={(event) => setSelectedMeetingId(event.target.value)}
                            >
                                {meetings.map((meeting) => (
                                    <option key={meeting.meetingId} value={meeting.meetingId}>
                                        {meeting.title}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </Card>

                {selectedMeetingId && (
                    <>
                        <Card className="integration-card">
                            <div className="integration-card__header">
                                <div>
                                    <h2 className="integration-card__title">{selectedMeeting?.title || '선택한 모임'}</h2>
                                    <p className="integration-card__description">
                                        대시보드의 `feeStatus`와 `/fees` 응답을 조합해 상단 요약과 멤버 목록을 구성합니다.
                                    </p>
                                </div>
                                <Button type="button" onClick={() => navigate(`/groups/${selectedMeetingId}/split`)}>
                                    정산 만들기
                                </Button>
                            </div>

                            <div className="integration-stats">
                                <div className="integration-stat">
                                    <span className="integration-stat__label">모임 잔액</span>
                                    <strong className="integration-stat__value">
                                        {formatMoney(dashboard?.meetingSummary?.balance)}
                                    </strong>
                                </div>
                                <div className="integration-stat">
                                    <span className="integration-stat__label">납부 완료</span>
                                    <strong className="integration-stat__value">{paidCount}명</strong>
                                </div>
                                <div className="integration-stat">
                                    <span className="integration-stat__label">미납 인원</span>
                                    <strong className="integration-stat__value">{pendingCount}명</strong>
                                </div>
                                <div className="integration-stat">
                                    <span className="integration-stat__label">총 청구 금액</span>
                                    <strong className="integration-stat__value">{formatMoney(totalFeeAmount)}</strong>
                                </div>
                            </div>
                        </Card>

                        <Card className="integration-card">
                            <h3 className="integration-card__title">멤버별 납부 상태</h3>
                            {isLoading && <div className="integration-note">납부 현황을 불러오는 중입니다.</div>}

                            {!isLoading && fees.length === 0 && (
                                <div className="integration-empty">현재 표시할 납부 항목이 없습니다.</div>
                            )}

                            {!isLoading && fees.length > 0 && (
                                <div className="integration-list">
                                    {fees.map((fee, index) => (
                                        <div key={`${fee.userName}-${index}`} className="integration-list-item">
                                            <div className="integration-list-item__content">
                                                <strong className="integration-list-item__title">{fee.userName}</strong>
                                                <span className="integration-list-item__meta">
                                                    청구 금액 {formatMoney(fee.amount)}
                                                </span>
                                            </div>
                                            <span className={getFeeStatusClassName(fee.status)}>
                                                {getFeeStatusLabel(fee.status)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>
                    </>
                )}
            </div>
        </PageShell>
    );
};

export default BillingStatusPage;
