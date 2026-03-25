import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, ChevronDown, ChevronUp } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import Card from '../components/ui/Card';
import Avatar, { AvatarGroup } from '../components/ui/Avatar';
import { getMeetings } from '../api/meetings';
import { useAuth } from '../auth/useAuth';
import MeetingCardMenu from '../components/ui/MeetingCardMenu';
import './MainPage.css';

const emptyList = [];

const MainPage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [meetings, setMeetings] = useState(emptyList);
    const [isExpanded, setIsExpanded] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');

    const loadMeetings = async () => {
        setIsLoading(true);
        setErrorMessage('');

        try {
            const response = await getMeetings();
            const activeMeetings = Array.isArray(response) ? response : emptyList;
            
            setMeetings(activeMeetings);

            // Sync lastVisitedGroupId if it's missing or invalid
            const currentLastId = localStorage.getItem('lastVisitedGroupId');
            if (activeMeetings.length > 0) {
                const isValid = activeMeetings.some(m => String(m.meetingId) === String(currentLastId));
                if (!isValid) {
                    localStorage.setItem('lastVisitedGroupId', String(activeMeetings[0].meetingId));
                }
            } else if (currentLastId) {
                localStorage.removeItem('lastVisitedGroupId');
            }
        } catch (error) {
            setErrorMessage(error.message || '모임 목록을 불러오지 못했습니다.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadMeetings();
    }, []);

    const displayedMeetings = useMemo(
        () => (isExpanded ? meetings : meetings.slice(0, 6)),
        [isExpanded, meetings],
    );

    const renderStateCard = (message) => (
        <Card className="group-card">
            <div className="group-card-header">
                <h3 className="group-name">안내</h3>
            </div>
            <div className="group-balance">
                <span className="amount" style={{ fontSize: '1rem' }}>{message}</span>
            </div>
        </Card>
    );

    return (
        <div className="main-page-container">
            <header className="detail-header desktop-only-flex">
                <div style={{ flex: 1 }}></div>
                <div className="header-actions">
                    <button
                        className="icon-btn-sm"
                        type="button"
                        disabled
                        title="검색 기능은 추후 연동 예정입니다."
                    >
                        <Search size={20} />
                    </button>
                    <NotificationDropdown />
                    <GroupContextMenu />
                </div>
            </header>

            <div className="main-sticky-header mobile-only-flex">
                <div
                    className="header-title"
                    style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#111827' }}
                >
                    홈
                </div>
                <div className="header-actions">
                    <button
                        className="icon-btn-sm"
                        type="button"
                        disabled
                        title="검색 기능은 추후 연동 예정입니다."
                    >
                        <Search size={20} />
                    </button>
                    <NotificationDropdown />
                    <GroupContextMenu />
                </div>
            </div>

            <div className="main-content-layout">
                <div className="greeting-section">
                    <h1 className="greeting">안녕하세요, {user?.name || '사용자'}님</h1>
                    <p className="greeting-sub">어떤 모임을 관리해볼까요?</p>
                </div>

                <section className="group-list-section">
                    <div className="section-header">
                        <h2>내 모임 <span className="count">{meetings.length}</span></h2>
                        <button className="add-group-btn" type="button" onClick={() => navigate('/create')}>
                            <Plus size={18} /> 새 모임
                        </button>
                    </div>

                    <div className="group-grid">
                        {isLoading && renderStateCard('모임 목록을 불러오는 중입니다.')}
                        {!isLoading && errorMessage && renderStateCard(errorMessage)}
                        {!isLoading && !errorMessage && meetings.length === 0 && renderStateCard('참여 중인 모임이 없습니다.')}

                        {!isLoading && !errorMessage && displayedMeetings.map((meeting) => (
                            <Card
                                key={meeting.meetingId}
                                className="group-card"
                                onClick={() => navigate(`/groups/${meeting.meetingId}`)}
                            >
                                <div className="group-card-header">
                                    <h3 className="group-name">{meeting.title}</h3>
                                    {meeting.role === 'OWNER' && (
                                        <MeetingCardMenu
                                            meetingId={meeting.meetingId}
                                            meetingTitle={meeting.title}
                                            onDeleteSuccess={loadMeetings}
                                        />
                                    )}
                                </div>

                                <div className="group-balance">
                                    <span className="currency">₩</span>
                                    <span className="amount">
                                        {Number(meeting.balance || 0).toLocaleString('ko-KR')}
                                    </span>
                                </div>

                                <div className="group-footer">
                                    <AvatarGroup
                                        max={4}
                                        totalCount={(meeting.members?.length ?? 0) + (meeting.remainingMemberCount ?? 0)}
                                    >
                                        {(meeting.members ?? []).map((member) => (
                                            <Avatar
                                                key={member.userId}
                                                name={member.userName}
                                                src={member.profileImg}
                                                size="sm"
                                                stacked
                                            />
                                        ))}
                                    </AvatarGroup>
                                </div>
                            </Card>
                        ))}
                    </div>

                    {!isLoading && !errorMessage && meetings.length > 6 && (
                        <div className="show-more-container">
                            <button className="show-more-btn" type="button" onClick={() => setIsExpanded((prev) => !prev)}>
                                {isExpanded ? (
                                    <>접기 <ChevronUp className="toggle-icon is-up" size={18} /></>
                                ) : (
                                    <>더보기 <ChevronDown className="toggle-icon is-down" size={18} /></>
                                )}
                            </button>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default MainPage;
