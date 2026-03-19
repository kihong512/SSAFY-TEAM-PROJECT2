import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Copy, MapPin, Receipt, Wallet } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import { getMeetingDashboard } from '../api/dashboard';
import { getMeetingDetail, getMeetingMembers } from '../api/meetings';
import { formatMoney, formatRelativeTime } from '../lib/formatters';

function getFeeStatusLabel(status) {
    switch (status) {
        case 'COMPLETED':
            return '납부 완료';
        case 'PENDING':
            return '납부 대기';
        case 'OVERDUE':
            return '연체';
        default:
            return status || '상태 없음';
    }
}

function getFeeStatusClassName(status) {
    switch (status) {
        case 'COMPLETED':
            return 'integration-chip';
        case 'OVERDUE':
            return 'integration-chip integration-chip--danger';
        case 'PENDING':
            return 'integration-chip integration-chip--warning';
        default:
            return 'integration-chip integration-chip--muted';
    }
}

const GroupDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [meeting, setMeeting] = useState(null);
    const [members, setMembers] = useState([]);
    const [dashboard, setDashboard] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [copyMessage, setCopyMessage] = useState('');

    useEffect(() => {
        let isMounted = true;

        async function loadMeetingBundle() {
            setIsLoading(true);
            setErrorMessage('');

            try {
                const [detailResult, memberResult, dashboardResult] = await Promise.allSettled([
                    getMeetingDetail(id),
                    getMeetingMembers(id),
                    getMeetingDashboard(id),
                ]);

                if (detailResult.status !== 'fulfilled') {
                    throw detailResult.reason;
                }

                if (!isMounted) {
                    return;
                }

                setMeeting(detailResult.value);
                setMembers(
                    memberResult.status === 'fulfilled'
                        ? memberResult.value
                        : detailResult.value.members ?? [],
                );
                setDashboard(dashboardResult.status === 'fulfilled' ? dashboardResult.value : null);
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '모임 상세 정보를 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadMeetingBundle();

        return () => {
            isMounted = false;
        };
    }, [id]);

    const paymentStatusByUserId = useMemo(() => {
        const entries = dashboard?.feeStatus?.members ?? [];
        return entries.reduce((accumulator, item) => {
            accumulator[item.userId] = item;
            return accumulator;
        }, {});
    }, [dashboard]);

    const paidMemberCount = dashboard?.feeStatus?.paidMemberCount ?? 0;
    const totalMemberCount = dashboard?.feeStatus?.totalMemberCount ?? members.length;

    const handleCopyInviteCode = async () => {
        if (!meeting?.inviteCode) {
            return;
        }

        try {
            await navigator.clipboard.writeText(meeting.inviteCode);
            setCopyMessage('초대 코드가 복사되었습니다.');
            window.setTimeout(() => setCopyMessage(''), 2000);
        } catch {
            setCopyMessage('초대 코드를 복사하지 못했습니다.');
        }
    };

    if (isLoading) {
        return (
            <PageShell title="모임 상세" backTo="/groups">
                <div className="integration-note">모임 정보를 불러오는 중입니다.</div>
            </PageShell>
        );
    }

    if (errorMessage) {
        return (
            <PageShell title="모임 상세" backTo="/groups">
                <div className="integration-error">{errorMessage}</div>
            </PageShell>
        );
    }

    return (
        <PageShell
            title={meeting?.title || '모임 상세'}
            backTo="/groups"
            actions={(
                <>
                    <NotificationDropdown />
                    <GroupContextMenu groupId={id} groupName={meeting?.title || ''} />
                </>
            )}
        >
            <div className="integration-stack">
                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div className="integration-summary">
                            <span className="integration-badge">실시간 백엔드 연동</span>
                            <h2 className="integration-card__title">
                                {dashboard?.meetingSummary?.meetingName || meeting?.title}
                            </h2>
                            <p className="integration-card__description">
                                초대 코드 {meeting?.inviteCode || '-'}로 멤버를 초대할 수 있습니다.
                            </p>
                        </div>

                        <Button type="button" variant="outline" size="sm" onClick={handleCopyInviteCode}>
                            <Copy size={16} />
                            초대 코드 복사
                        </Button>
                    </div>

                    {copyMessage && <div className="integration-note">{copyMessage}</div>}

                    <div className="integration-stats">
                        <div className="integration-stat">
                            <span className="integration-stat__label">모임 잔액</span>
                            <strong className="integration-stat__value">
                                {formatMoney(dashboard?.meetingSummary?.balance)}
                            </strong>
                        </div>
                        <div className="integration-stat">
                            <span className="integration-stat__label">기본 회비</span>
                            <strong className="integration-stat__value">
                                {dashboard?.meetingSummary?.duesAmount
                                    ? formatMoney(dashboard.meetingSummary.duesAmount)
                                    : '미설정'}
                            </strong>
                        </div>
                        <div className="integration-stat">
                            <span className="integration-stat__label">납부 현황</span>
                            <strong className="integration-stat__value">
                                {`${paidMemberCount}/${totalMemberCount || 0}명`}
                            </strong>
                        </div>
                    </div>

                    <div className="integration-actions">
                        <Button type="button" onClick={() => navigate(`/groups/${id}/expenses`)}>
                            <Receipt size={16} />
                            지출 내역
                        </Button>
                        <Button type="button" variant="outline" onClick={() => navigate(`/groups/${id}/split`)}>
                            <Wallet size={16} />
                            정산 요청
                        </Button>
                        <Button type="button" variant="ghost" onClick={() => navigate(`/timeline?groupId=${id}`)}>
                            타임라인 보기
                        </Button>
                        <Button type="button" variant="ghost" onClick={() => navigate(`/timeline/map?groupId=${id}`)}>
                            <MapPin size={16} />
                            지도 보기
                        </Button>
                    </div>
                </Card>

                <div className="integration-grid integration-grid--2">
                    <div className="integration-stack">
                        <Card className="integration-card">
                            <div className="integration-card__header">
                                <div>
                                    <h3 className="integration-card__title">멤버</h3>
                                    <p className="integration-card__description">모임 멤버와 현재 납부 상태입니다.</p>
                                </div>
                                <span className="integration-badge">{members.length}명</span>
                            </div>

                            {members.length === 0 && (
                                <div className="integration-empty">아직 참여한 멤버가 없습니다.</div>
                            )}

                            {members.length > 0 && (
                                <div className="integration-list">
                                    {members.map((member) => {
                                        const feeStatus = paymentStatusByUserId[member.userId];

                                        return (
                                            <div key={member.userId} className="integration-list-item">
                                                <div className="integration-avatar-row">
                                                    <Avatar
                                                        name={member.userName}
                                                        src={member.profileImg}
                                                        size="md"
                                                    />
                                                    <div className="integration-avatar-row__content">
                                                        <strong className="integration-list-item__title">{member.userName}</strong>
                                                        <span className="integration-list-item__meta">
                                                            {member.role || 'MEMBER'}
                                                        </span>
                                                    </div>
                                                </div>
                                                <span className={getFeeStatusClassName(feeStatus?.status)}>
                                                    {getFeeStatusLabel(feeStatus?.status)}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </Card>

                        <Card className="integration-card">
                            <div className="integration-card__header">
                                <div>
                                    <h3 className="integration-card__title">최근 지출</h3>
                                    <p className="integration-card__description">대시보드 요약 기준 최근 거래입니다.</p>
                                </div>
                                <Link className="integration-badge" to={`/groups/${id}/expenses`}>
                                    전체 보기
                                </Link>
                            </div>

                            {(dashboard?.expenses ?? []).length === 0 && (
                                <div className="integration-empty">표시할 지출 내역이 없습니다.</div>
                            )}

                            {(dashboard?.expenses ?? []).length > 0 && (
                                <div className="integration-list">
                                    {dashboard.expenses.map((expense, index) => (
                                        <div key={`${expense.date}-${expense.merchantName}-${index}`} className="integration-list-item">
                                            <div className="integration-list-item__content">
                                                <strong className="integration-list-item__title">
                                                    {expense.merchantName || '가맹점 없음'}
                                                </strong>
                                                <span className="integration-list-item__meta">
                                                    {`${expense.categoryName || '분류 없음'} · ${expense.date || '-'}`}
                                                </span>
                                            </div>
                                            <strong className="integration-list-item__value">{formatMoney(expense.amount)}</strong>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>
                    </div>

                    <div className="integration-stack">
                        <Card className="integration-card">
                            <div className="integration-card__header">
                                <div>
                                    <h3 className="integration-card__title">최근 타임라인</h3>
                                    <p className="integration-card__description">최근 작성된 게시물 일부를 미리 봅니다.</p>
                                </div>
                                <Link className="integration-badge" to={`/timeline?groupId=${id}`}>
                                    전체 보기
                                </Link>
                            </div>

                            {(dashboard?.timelines ?? []).length === 0 && (
                                <div className="integration-empty">아직 작성된 타임라인이 없습니다.</div>
                            )}

                            {(dashboard?.timelines ?? []).length > 0 && (
                                <div className="integration-list">
                                    {dashboard.timelines.map((timeline) => (
                                        <button
                                            key={timeline.postId}
                                            className="integration-link-card"
                                            type="button"
                                            onClick={() => navigate(`/timeline?groupId=${id}`)}
                                        >
                                            <div className="integration-list-item__content">
                                                <strong className="integration-list-item__title">{timeline.title}</strong>
                                                <span className="integration-list-item__meta">
                                                    {formatRelativeTime(timeline.createdAt)}
                                                </span>
                                            </div>
                                            <ArrowRight size={16} />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </Card>

                        <Card className="integration-card">
                            <div className="integration-card__header">
                                <div>
                                    <h3 className="integration-card__title">회비 상태 요약</h3>
                                    <p className="integration-card__description">미납 멤버와 납부 진행률을 바로 확인합니다.</p>
                                </div>
                                <Link className="integration-badge" to={`/billing?groupId=${id}`}>
                                    납부 현황
                                </Link>
                            </div>

                            {!dashboard?.feeStatus && (
                                <div className="integration-empty">회비 요약 데이터를 아직 불러오지 못했습니다.</div>
                            )}

                            {dashboard?.feeStatus && (
                                <>
                                    <div className="integration-stats">
                                        <div className="integration-stat">
                                            <span className="integration-stat__label">총 멤버</span>
                                            <strong className="integration-stat__value">{dashboard.feeStatus.totalMemberCount}명</strong>
                                        </div>
                                        <div className="integration-stat">
                                            <span className="integration-stat__label">완료 멤버</span>
                                            <strong className="integration-stat__value">{dashboard.feeStatus.paidMemberCount}명</strong>
                                        </div>
                                    </div>

                                    <div className="integration-list">
                                        {dashboard.feeStatus.members.map((member) => (
                                            <div key={member.userId} className="integration-list-item">
                                                <div className="integration-avatar-row">
                                                    <Avatar
                                                        name={member.userName}
                                                        src={member.profileImg}
                                                        size="sm"
                                                    />
                                                    <strong className="integration-list-item__title">{member.userName}</strong>
                                                </div>
                                                <span className={getFeeStatusClassName(member.status)}>
                                                    {getFeeStatusLabel(member.status)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </Card>
                    </div>
                </div>
            </div>
        </PageShell>
    );
};

export default GroupDetailPage;
