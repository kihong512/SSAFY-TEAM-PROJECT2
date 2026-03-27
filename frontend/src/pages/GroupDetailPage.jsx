import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
    ArrowRight,
    Bed,
    Car,
    ChevronDown,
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
import Card from '../components/ui/Card';
import Avatar from '../components/ui/Avatar';
import TimelineMapPreview from '../components/timeline/TimelineMapPreview';
import { getMeetingDashboard } from '../api/dashboard';
import { getMeetingDetail, getMeetingMembers, getMeetings } from '../api/meetings';
import { getTimelinePosts } from '../api/timeline';
import { getMeetingTransactions } from '../api/accounts';
import { useAuth } from '../auth/useAuth';
import { isDepositTransaction } from '../lib/transactions';
import { normalizeTimelinePosts } from '../lib/timelineEntries';
import { formatMoney, formatRelativeTime } from '../lib/formatters';
import './GroupDetailPage.css';
import characterSitting from '../assets/character-sitting.png';
import characterStanding from '../assets/character-standing.png';
import timelineBlue from '../assets/timeline_blue.png';
import timelinePink from '../assets/timeline_pink.png';

function isResolvedStatus(status) {
    return status === 'COMPLETED' || status === 'PAID' || status === 'RESCUED';
}

function getFeeStatusLabel(status) {
    if (status === 'RESCUED') {
        return '구제';
    }
    return isResolvedStatus(status) ? '완료' : '미납';
}

function getFeeStatusClassName(status) {
    if (status === 'RESCUED') {
        return 'status-rescued';
    }
    return isResolvedStatus(status) ? 'status-success' : 'status-danger';
}

function getExpenseIcon(categoryName) {
    if (!categoryName) {
        return '💳';
    }

    if (categoryName.includes('카페')) return '☕';
    if (categoryName.includes('식')) return '🍜';
    if (categoryName.includes('교통')) return '🚌';
    if (categoryName.includes('숙박')) return '🏨';
    return '💳';
}

function renderDashboardExpenseIcon(categoryName) {
    if (!categoryName) {
        return <Receipt size={24} />;
    }

    if (categoryName.includes('카페')) return <Coffee size={24} />;
    if (categoryName.includes('식')) return <Utensils size={24} />;
    if (categoryName.includes('교통')) return <Car size={24} />;
    if (categoryName.includes('숙소') || categoryName.includes('숙박')) return <Bed size={24} />;
    if (categoryName.includes('관광')) return <Ticket size={24} />;
    if (categoryName.includes('쇼핑')) return <ShoppingBag size={24} />;
    return <Receipt size={24} />;
}

function getDashboardExpenseIconClass(categoryName) {
    if (!categoryName) {
        return 'etc';
    }

    if (categoryName.includes('카페')) return 'cafe';
    if (categoryName.includes('식')) return 'meal';
    if (categoryName.includes('교통')) return 'transport';
    if (categoryName.includes('숙소') || categoryName.includes('숙박')) return 'accommodation';
    if (categoryName.includes('관광')) return 'tour';
    if (categoryName.includes('쇼핑')) return 'shopping';
    return 'etc';
}

const GroupDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    // Navigation guard for deleted groups
    useEffect(() => {
        const deletedIds = JSON.parse(localStorage.getItem('deletedGroupIds') || '[]').map(String);
        if (id && deletedIds.includes(String(id))) {
            navigate('/groups', { replace: true });
        }
    }, [id, navigate]);
    const [meeting, setMeeting] = useState(null);
    const [members, setMembers] = useState([]);
    const [dashboard, setDashboard] = useState(null);
    const [myMeetings, setMyMeetings] = useState([]);
    const [timelinePhotos, setTimelinePhotos] = useState([]);
    const [timelineEntries, setTimelineEntries] = useState([]);
    const [recentExpenses, setRecentExpenses] = useState([]);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
    const [isLoading, setIsLoading] = useState(true);
    const titleRefMobile = useRef(null);
    const titleRefDesktop = useRef(null);
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        if (id) {
            localStorage.setItem('lastViewedGroupId', id);
        }
    }, [id]);

    useEffect(() => {
        let isMounted = true;

        async function loadMeetingBundle() {
            if (id === 'none') {
                setIsLoading(false);
                return;
            }
            setIsLoading(true);
            setErrorMessage('');

            try {
                const currentDate = new Date();
                const [detailResult, memberResult, dashboardResult, meetingsResult, timelineResult, transactionsResult] = await Promise.allSettled([
                    getMeetingDetail(id),
                    getMeetingMembers(id),
                    getMeetingDashboard(id),
                    getMeetings(),
                    getTimelinePosts(id, { size: 10 }),
                    getMeetingTransactions(id, {
                        year: String(currentDate.getFullYear()),
                        month: String(currentDate.getMonth() + 1).padStart(2, '0'),
                    }),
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
                setMyMeetings(meetingsResult.status === 'fulfilled' && Array.isArray(meetingsResult.value) ? meetingsResult.value : []);

                if (timelineResult.status === 'fulfilled') {
                    const normalized = normalizeTimelinePosts(timelineResult.value);
                    setTimelineEntries(normalized);
                    const postsForWidget = normalized.slice(0, 3).map((post) => {
                        let imageUrl = null;
                        if (post.images && post.images.length > 0) {
                            imageUrl = post.images[0];
                        } else {
                            imageUrl = Math.random() > 0.5 ? timelineBlue : timelinePink;
                        }
                        
                        return {
                            postId: post.postId,
                            title: post.title,
                            createdAt: post.createdAt,
                            imageUrl: imageUrl
                        };
                    });
                    setTimelinePhotos(postsForWidget);
                } else {
                    setTimelineEntries([]);
                    setTimelinePhotos([]);
                }

                if (transactionsResult.status === 'fulfilled' && Array.isArray(transactionsResult.value)) {
                    const latest = transactionsResult.value.slice(0, 2).map(t => ({
                        categoryName: t.categoryName,
                        merchantName: t.merchantName || t.transactionSummary || '지출 내역',
                        date: t.transactionDate || '-',
                        amount: t.transactionBalance || 0,
                        isDeposit: isDepositTransaction(t.transactionType)
                    }));
                    setRecentExpenses(latest);
                } else {
                    setRecentExpenses([]);
                }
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

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (!event.target.closest('.header-title-dropdown')) {
                setIsDropdownOpen(false);
            }
        };

        const handleCloseDropdown = () => {
            if (isDropdownOpen) {
                setIsDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        if (isDropdownOpen) {
            window.addEventListener('scroll', handleCloseDropdown, { passive: true });
            window.addEventListener('resize', handleCloseDropdown, { passive: true });
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('scroll', handleCloseDropdown);
            window.removeEventListener('resize', handleCloseDropdown);
        };
    }, [isDropdownOpen]);

    const feeStatusByUserId = useMemo(() => {
        const items = dashboard?.feeStatus?.members ?? [];
        return items.reduce((accumulator, item) => {
            accumulator[item.userId] = item;
            return accumulator;
        }, {});
    }, [dashboard]);

    const currentUserGroupRole = useMemo(() => {
        if (!user?.userId || !Array.isArray(meeting?.members)) {
            return null;
        }

        const currentMember = meeting.members.find((member) => String(member.userId) === String(user.userId));
        return currentMember?.role ?? null;
    }, [meeting?.members, user?.userId]);

    const paidMemberCount = dashboard?.feeStatus?.paidMemberCount ?? 0;
    const totalMemberCount = dashboard?.feeStatus?.totalMemberCount ?? members.length;
    const paymentPercent = totalMemberCount > 0
        ? Math.round((paidMemberCount / totalMemberCount) * 100)
        : 0;

    const displayedMembers = members.slice(0, 5);
    const duesAmount = dashboard?.meetingSummary?.duesAmount;
    const hasDuesAmount = Boolean(duesAmount);

    const renderTitleContent = (chevronSize) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {meeting?.title || '모임'} <ChevronDown size={chevronSize} color="white" />
        </div>
    );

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
            <div ref={titleRefMobile} className="header-title header-title-dropdown" style={{ margin: 0, fontSize: '1.1rem', color: 'white', cursor: 'pointer', position: 'relative' }} onClick={(e) => handleDropdownToggle(e, titleRefMobile)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {id === 'none' ? '모임 없음' : (meeting?.title || '모임')} <ChevronDown size={20} color="white" />
                </div>
            </div>
            <div className="header-actions">
                <NotificationDropdown iconColor="white" />
                <GroupContextMenu
                    iconColor="white"
                    groupId={id}
                    groupName={meeting?.title || '모임'}
                    groupRole={currentUserGroupRole}
                    meetingAccountNo={meeting?.accountNo || ''}
                    inviteCode={meeting?.inviteCode}
                />
            </div>
        </div>
    );

    if (id === 'none') {
        return (
            <div className="group-detail-page" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
                <header className="detail-header desktop-only-flex">
                    <div className="header-actions">
                        <NotificationDropdown />
                        <GroupContextMenu groupId={id} groupName="모임" groupRole={currentUserGroupRole} meetingAccountNo={meeting?.accountNo || ''} />
                    </div>
                </header>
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

    if (isLoading) {
        return (
            <div className="group-detail-page" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
                <header className="detail-header desktop-only-flex">
                    <div className="header-actions">
                        <NotificationDropdown />
                        <GroupContextMenu groupId={id} groupName="모임" groupRole={currentUserGroupRole} meetingAccountNo={meeting?.accountNo || ''} />
                    </div>
                </header>
                <Card className="dashboard-widget">
                    <div className="widget-header"><h3>모임 상세</h3></div>
                    <p>모임 정보를 불러오는 중입니다.</p>
                </Card>
            </div>
        );
    }

    if (errorMessage) {
        return (
            <div className="group-detail-page" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
                <header className="detail-header desktop-only-flex">
                    <div className="header-actions">
                        <NotificationDropdown />
                        <GroupContextMenu groupId={id} groupName="모임" groupRole={currentUserGroupRole} meetingAccountNo={meeting?.accountNo || ''} />
                    </div>
                </header>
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
        <div className="group-detail-page" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
            <header className="detail-header desktop-only-flex">
                <div className="header-actions">
                    <NotificationDropdown />

                    <GroupContextMenu
                        groupId={id}
                        groupName={meeting?.title || '모임'}
                        groupRole={currentUserGroupRole}
                        meetingAccountNo={meeting?.accountNo || ''}
                        inviteCode={meeting?.inviteCode}
                    />
                </div>
            </header>

            {renderStickyHeader()}

            <div className="dashboard-grid">
                <section className="dashboard-main-card">
                    <div className="card-top-info" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div className="card-title-area">
                            <div ref={titleRefDesktop} className="header-title header-title-dropdown desktop-only" style={{ margin: 0, color: 'white', textShadow: '0 2px 4px rgba(0,0,0,0.1)', cursor: 'pointer', position: 'relative' }} onClick={(e) => handleDropdownToggle(e, titleRefDesktop)}>
                                {renderTitleContent(24)}
                            </div>
                            <div className="group-account-number" data-selectable="true">
                                {meeting?.accountNo ? `계좌번호 ${meeting.accountNo}` : '계좌번호를 확인할 수 없습니다'}
                            </div>
                            <span
                                className={`info-badge${hasDuesAmount ? '' : ' is-placeholder'}`}
                                aria-hidden={!hasDuesAmount}
                            >
                                {hasDuesAmount
                                    ? `회비 납부 ${paidMemberCount}/${totalMemberCount || 0}명 완료`
                                    : '\u00A0'}
                            </span>
                        </div>
                    </div>

                    <div className="balance-info">
                        <div className="balance-label">모임 잔액</div>
                        <div className="balance-amount">
                            <span className="currency">₩</span>{Number(dashboard?.meetingSummary?.balance || 0).toLocaleString('ko-KR')}
                        </div>
                        <div
                            className={`monthly-fee${hasDuesAmount ? '' : ' is-placeholder'}`}
                            aria-hidden={!hasDuesAmount}
                        >
                            {hasDuesAmount ? `이번 달 회비 ${formatMoney(duesAmount)}/인` : '\u00A0'}
                        </div>
                    </div>

                    <div className="card-illustration">
                        <img className="character-standing" src={characterStanding} alt="캐릭터" />
                    </div>
                </section>

                <div className="scrollable-widgets-wrapper">
                    <Card className="dashboard-widget payment-widget">
                        <div className="widget-header payment-widget-header">
                            <h3>이번 달 납부 현황</h3>
                            {!!duesAmount && (
                                <Link to={`/billing?groupId=${id}`} className="text-btn">
                                    납부 현황 보기 <ArrowRight size={16} />
                                </Link>
                            )}
                        </div>

                        {!duesAmount ? (
                            <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--color-text-sub)', fontSize: '0.875rem', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                                이번 달 회비가 아직 설정되지 않았습니다
                            </div>
                        ) : (
                            <>
                                <div className="circular-progress-container desktop-only">
                                    <svg className="circular-chart" viewBox="0 0 36 36">
                                        <path
                                            className="circle-bg"
                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                        />
                                        <path
                                            className="circle"
                                            strokeDasharray={`${paymentPercent}, 100`}
                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                        />
                                    </svg>
                                    <div className="circular-progress-text">
                                        <strong>{paidMemberCount}/{totalMemberCount || 0}</strong>
                                        <span>납부완료</span>
                                    </div>
                                </div>

                                <div className="mobile-payment-widget mobile-only">
                                    <div className="bar-progress-container">
                                        <div className="bar-progress-track">
                                            <div className="bar-progress-fill" style={{ width: `${paymentPercent}%` }}></div>
                                        </div>
                                        <div className="bar-progress-stats">
                                            <span className="paid-count"><strong>{paidMemberCount}/{totalMemberCount || 0}</strong>명 납부완료</span>
                                            <span className="paid-percentage">{paymentPercent}%</span>
                                        </div>
                                    </div>
                                    <div className="horizontal-member-list">
                                        {displayedMembers.map((member) => {
                                            const status = feeStatusByUserId[member.userId]?.status;
                                            const resolved = isResolvedStatus(status);

                                            return (
                                                <div key={member.userId} className="horizontal-member-item">
                                                    <Avatar
                                                        size="md"
                                                        name={member.userName}
                                                        src={member.profileImg}
                                                        className={resolved ? '' : 'unpaid-avatar'}
                                                    />
                                                    <span className={resolved ? '' : 'unpaid-name'}>{member.userName}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="vertical-member-list desktop-only-flex">
                                    {displayedMembers.map((member) => {
                                        const status = feeStatusByUserId[member.userId]?.status;
                                        const resolved = isResolvedStatus(status);

                                        return (
                                            <div key={member.userId} className="vertical-member-item">
                                                <div className="payment-member-info">
                                                    <Avatar
                                                        size="sm"
                                                        name={member.userName}
                                                        src={member.profileImg}
                                                        className={resolved ? '' : 'unpaid-avatar'}
                                                    />
                                                    <span className="member-name-ellipsis">
                                                        {member.userName}
                                                    </span>
                                                </div>
                                                <span className={`status-pill ${getFeeStatusClassName(status)}`}>
                                                    {getFeeStatusLabel(status)}
                                                    {!resolved && <ArrowRight size={12} />}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="payment-footer-action desktop-only" style={{ marginTop: 'auto', paddingTop: '16px' }}>
                                    <Button
                                        variant="outline"
                                        fullWidth
                                        className="btn-view-all"
                                        onClick={() => navigate(`/billing?groupId=${id}`)}
                                    >
                                        전체 보기
                                    </Button>
                                </div>
                            </>
                        )}
                    </Card>

                    <div className="mobile-only">
                        <div className="mobile-action-grid">
                            <Link to={`/groups/${id}/expenses`} className="action-card-btn">
                                <Receipt size={24} className="action-icon" />
                                <span>소비 내역</span>
                            </Link>
                            <button
                                className="action-card-btn"
                                type="button"
                                onClick={() => navigate(`/timeline/map?groupId=${id}`, {
                                    state: { backPath: location.pathname + location.search, backLabel: '모임 상세' }
                                })}
                            >
                                <MapPin size={24} className="action-icon" />
                                <span>지도 보기</span>
                            </button>
                        </div>
                    </div>

                    <Card className="dashboard-widget map-widget desktop-only-flex" padding="none">
                        <div className="widget-header custom-map-header">
                            <h3>지도</h3>
                            <button
                                className="text-btn"
                                type="button"
                                onClick={() =>
                                    navigate(`/timeline/map?groupId=${id}`, {
                                        state: {
                                            backLabel: '대시보드',
                                            backPath: `/groups/${id}`,
                                        },
                                    })
                                }
                            >
                                더 보기 <ArrowRight size={16} />
                            </button>
                        </div>
                        <TimelineMapPreview entries={timelineEntries} />
                    </Card>

                    <Card className="dashboard-widget expense-widget desktop-only-flex">
                        <div className="widget-header">
                            <h3>소비 내역</h3>
                            <Link to={`/groups/${id}/expenses`} className="text-btn">
                                더 보기 <ArrowRight size={16} />
                            </Link>
                        </div>
                        <div className="expense-list">
                            {recentExpenses.length === 0 && (
                                <div className="expense-item">
                                    <div className="expense-details">
                                        <div className="expense-name">지출 내역이 없습니다</div>
                                        <div className="expense-date" style={{ marginTop: '8px' }}>새 지출이 등록되면 여기에 표시됩니다</div>
                                    </div>
                                </div>
                            )}

                            {recentExpenses.map((expense, index) => (
                                <div key={`${expense.date}-${expense.merchantName}-${index}`} className="expense-item" onClick={() => navigate(`/groups/${id}/expenses`)}>
                                    <div className={`expense-icon ${getDashboardExpenseIconClass(expense.categoryName)}`}>
                                        {renderDashboardExpenseIcon(expense.categoryName)}
                                    </div>
                                    <div className="expense-details">
                                        <div className="expense-name">{expense.merchantName || '가맹점 정보 없음'}</div>
                                        <div className="expense-date">{expense.date || '-'}</div>
                                    </div>
                                    <div className="expense-cost" style={{ color: expense.isDeposit ? '#2A8C57' : '#E2886E' }}>
                                        {expense.isDeposit ? '+' : '-'} {formatMoney(expense.amount)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>

                    <Card className="dashboard-widget timeline-widget">
                        <div className="widget-header">
                            <h3>타임라인</h3>
                            <button className="text-btn" onClick={() => navigate(`/timeline?groupId=${id}`)}>더 보기 <ArrowRight size={16} /></button>
                        </div>
                        {timelinePhotos.length === 0 ? (
                            <div
                                className="map-placeholder"
                                style={{ flexGrow: 1, cursor: 'pointer' }}
                                onClick={() => navigate(`/timeline?groupId=${id}`)}
                            >
                                아직 등록된 타임라인이 없습니다
                            </div>
                        ) : (
                            <div className="dashboard-timeline-scroll">
                                {timelinePhotos.map((photo, index) => (
                                    <div
                                        key={`${photo.postId}-${index}`}
                                        className="dashboard-timeline-card"
                                        onClick={() => navigate(`/timeline?groupId=${id}`)}
                                    >
                                        <img
                                            src={photo.imageUrl}
                                            alt="timeline"
                                            className="dashboard-timeline-card-img"
                                        />
                                        <div className="dashboard-timeline-card-content">
                                            <div className="dashboard-timeline-date">{formatRelativeTime(photo.createdAt)}</div>
                                            <div className="dashboard-timeline-title">
                                                {photo.title}
                                                <MapPin size={14} className="dashboard-timeline-pin-icon" />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>

                    <div className="split-action-widget" onClick={() => navigate(`/groups/${id}/split`)} style={{ cursor: 'pointer' }}>
                        <div className="split-text">
                            <h3>정산하기</h3>
                            <p>균등 분배 & 랜덤 분배 & 랜덤 구제 </p>
                        </div>
                        <div className="split-image-righted">
                            <img src={characterSitting} alt="N빵 캐릭터" />
                        </div>
                        <button className="split-btn" type="button">
                            시작하기 <ArrowRight size={20} />
                        </button>
                    </div>
                </div>
            </div>

            {isDropdownOpen && createPortal(
                <div className="meeting-dropdown animate-fade-in header-title-dropdown" style={{
                    position: 'absolute',
                    top: dropdownPos.top + 12,
                    left: dropdownPos.left,
                    backgroundColor: 'white',
                    borderRadius: '12px',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
                    zIndex: 99999,
                    minWidth: '220px',
                    color: '#333',
                    textShadow: 'none',
                    overflow: 'hidden',
                    padding: '8px 0'
                }}>
                    <div style={{
                        maxHeight: '260px',
                        overflowY: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        fontWeight: 'normal',
                    }}>
                        {myMeetings.length === 0 ? (
                            <div style={{ padding: '12px 20px', fontSize: '0.875rem', color: '#999', textAlign: 'center' }}>모임이 없습니다.</div>
                        ) : myMeetings.map((m, idx) => (
                            <div
                                key={m.id || m.meetingId}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsDropdownOpen(false);
                                    navigate(`/groups/${m.id || m.meetingId}`);
                                }}
                                style={{
                                    padding: '14px 20px',
                                    fontSize: '1rem',
                                    borderBottom: idx === myMeetings.length - 1 ? 'none' : '1px solid #f0f0f0',
                                    cursor: 'pointer',
                                    fontWeight: Number(m.id || m.meetingId) === Number(id) ? '800' : '500',
                                    color: Number(m.id || m.meetingId) === Number(id) ? '#2A8C57' : '#333',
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

export default GroupDetailPage;
