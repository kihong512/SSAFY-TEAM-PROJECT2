import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Search, ChevronDown, ChevronUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AvatarGroup } from '../components/ui/Avatar';
import Avatar from '../components/ui/Avatar';
import Card from '../components/ui/Card';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import PageShell from '../components/layout/PageShell';
import { getMeetings } from '../api/meetings';
import { formatMoney } from '../lib/formatters';
import { useAuth } from '../auth/useAuth';
import './MainPage.css';

const emptyList = [];

function SearchAction() {
    return (
        <button className="icon-btn-sm" type="button" disabled title="검색 기능은 추후 연동 예정입니다.">
            <Search size={20} />
        </button>
    );
}

const MainPage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [meetings, setMeetings] = useState(emptyList);
    const [isExpanded, setIsExpanded] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        let isMounted = true;

        async function loadMeetings() {
            setIsLoading(true);
            setErrorMessage('');

            try {
                const response = await getMeetings();
                if (isMounted) {
                    setMeetings(Array.isArray(response) ? response : emptyList);
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '모임 목록을 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadMeetings();

        return () => {
            isMounted = false;
        };
    }, []);

    const displayedMeetings = useMemo(
        () => (isExpanded ? meetings : meetings.slice(0, 3)),
        [isExpanded, meetings],
    );

    return (
        <PageShell
            title="내 모임"
            hideBack
            actions={(
                <>
                    <SearchAction />
                    <NotificationDropdown />
                    <GroupContextMenu />
                </>
            )}
        >
            <div className="main-page-container">
                <div className="greeting-section">
                    <h2 className="greeting">{user?.name ? `${user.name}님, 안녕하세요` : '안녕하세요'}</h2>
                    <p className="greeting-sub">참여 중인 모임과 현재 잔액을 한눈에 확인하세요.</p>
                </div>

                <section className="group-list-section">
                    <div className="section-header">
                        <h2>
                            내 모임 <span className="count">{meetings.length}</span>
                        </h2>
                        <button className="add-group-btn" type="button" onClick={() => navigate('/create')}>
                            <Plus size={18} /> 모임 만들기
                        </button>
                    </div>

                    {isLoading && (
                        <Card className="group-card">
                            <p>모임 목록을 불러오는 중입니다.</p>
                        </Card>
                    )}

                    {!isLoading && errorMessage && (
                        <Card className="group-card">
                            <p>{errorMessage}</p>
                        </Card>
                    )}

                    {!isLoading && !errorMessage && meetings.length === 0 && (
                        <Card className="group-card">
                            <p>참여 중인 모임이 없습니다. 새 모임을 만들거나 초대 코드를 통해 참여해 보세요.</p>
                        </Card>
                    )}

                    {!isLoading && !errorMessage && meetings.length > 0 && (
                        <>
                            <div className="group-grid">
                                {displayedMeetings.map((meeting) => (
                                    <Card
                                        key={meeting.meetingId}
                                        className="group-card"
                                        onClick={() => navigate(`/groups/${meeting.meetingId}`)}
                                    >
                                        <div className="group-card-header">
                                            <h3 className="group-name">{meeting.title}</h3>
                                            <div className="group-menu">{meeting.role}</div>
                                        </div>

                                        <div className="group-balance">
                                            <span className="amount">{formatMoney(meeting.balance)}</span>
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

                            {meetings.length > 3 && (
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
                        </>
                    )}
                </section>
            </div>
        </PageShell>
    );
};

export default MainPage;
