import React, { useEffect, useMemo, useState } from 'react';
import { Check, CheckCheck, ChevronDown, ChevronUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { getMeetings } from '../api/meetings';
import {
    getNotifications,
    markAllNotificationsAsRead,
    markNotificationAsRead,
} from '../api/notifications';
import { formatDateTime } from '../lib/formatters';
import { getNotificationMeta } from '../lib/notifications';

const PushNotificationPage = () => {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [meetings, setMeetings] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [isExpanded, setIsExpanded] = useState(false);
    const [isGroupExpanded, setIsGroupExpanded] = useState(false);
    const [isGroupListExpanded, setIsGroupListExpanded] = useState(false);
    const [toggles, setToggles] = useState({
        personalAccount: true,
        groupAccount: true,
        splitBill: true,
    });
    const [groupToggles, setGroupToggles] = useState({});

    useEffect(() => {
        let isMounted = true;

        async function loadPageData() {
            setIsLoading(true);
            setErrorMessage('');

            try {
                const [notificationsResponse, meetingsResponse] = await Promise.all([
                    getNotifications(),
                    getMeetings(),
                ]);

                if (!isMounted) {
                    return;
                }

                const nextNotifications = Array.isArray(notificationsResponse) ? notificationsResponse : [];
                const nextMeetings = Array.isArray(meetingsResponse) ? meetingsResponse : [];

                setNotifications(nextNotifications);
                setMeetings(nextMeetings);
                setGroupToggles((prev) =>
                    nextMeetings.reduce((accumulator, meeting) => {
                        accumulator[meeting.meetingId] = prev[meeting.meetingId] ?? true;
                        return accumulator;
                    }, {}),
                );
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '알림 페이지를 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadPageData();

        return () => {
            isMounted = false;
        };
    }, []);

    const displayedNotifications = useMemo(
        () => (isExpanded ? notifications : notifications.slice(0, 5)),
        [isExpanded, notifications],
    );

    const displayedMeetings = useMemo(
        () => (isGroupListExpanded ? meetings : meetings.slice(0, 3)),
        [isGroupListExpanded, meetings],
    );

    const unreadCount = notifications.filter((notification) => !notification.isRead).length;

    const handleToggle = (key) => {
        setToggles((prev) => {
            const nextValue = !prev[key];

            if (key === 'groupAccount') {
                setGroupToggles((previousGroups) =>
                    Object.keys(previousGroups).reduce((accumulator, meetingId) => {
                        accumulator[meetingId] = nextValue;
                        return accumulator;
                    }, {}),
                );
            }

            return {
                ...prev,
                [key]: nextValue,
            };
        });
    };

    const handleGroupToggle = (meetingId) => {
        setGroupToggles((prev) => ({
            ...prev,
            [meetingId]: !prev[meetingId],
        }));
    };

    const handleMarkAsRead = async (notificationId) => {
        const previousNotifications = notifications;
        setNotifications((prev) =>
            prev.map((notification) =>
                notification.notificationId === notificationId
                    ? { ...notification, isRead: true }
                    : notification,
            ),
        );

        try {
            await markNotificationAsRead(notificationId);
        } catch (error) {
            setNotifications(previousNotifications);
            setErrorMessage(error.message || '알림을 읽음 처리하지 못했습니다.');
        }
    };

    const handleMarkAllAsRead = async () => {
        const previousNotifications = notifications;
        setNotifications((prev) => prev.map((notification) => ({ ...notification, isRead: true })));

        try {
            await markAllNotificationsAsRead();
        } catch (error) {
            setNotifications(previousNotifications);
            setErrorMessage(error.message || '알림을 읽음 처리하지 못했습니다.');
        }
    };

    return (
        <PageShell
            title="푸시 알림"
            backTo="/profile"
            actions={<GroupContextMenu />}
        >
            <div className="integration-stack">
                <div className="integration-note">
                    알림 히스토리는 실제 API와 연결되어 있고, 아래 토글 설정은 아직 저장 API가 없어서 이 브랜치에서는 로컬 상태로만 유지됩니다.
                </div>

                {errorMessage && <div className="integration-error">{errorMessage}</div>}

                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div>
                            <h2 className="integration-card__title">알림 설정</h2>
                            <p className="integration-card__description">미지원 설정은 기존 목업 동작을 그대로 유지합니다.</p>
                        </div>
                    </div>

                    <div className="integration-stack">
                        <div className="integration-toggle-row">
                            <div className="integration-toggle-row__text">
                                <strong>내 계좌 입출금 알림</strong>
                                <span className="integration-muted">개인 계좌 이체와 입출금 알림을 표시합니다.</span>
                            </div>
                            <input
                                className="integration-toggle"
                                type="checkbox"
                                checked={toggles.personalAccount}
                                onChange={() => handleToggle('personalAccount')}
                            />
                        </div>

                        <div className="integration-toggle-row">
                            <div className="integration-toggle-row__text">
                                <strong>모임 알림</strong>
                                <span className="integration-muted">모임별 알림은 펼친 뒤 개별 토글로 조정할 수 있습니다.</span>
                            </div>
                            <div className="integration-inline">
                                <Button type="button" variant="ghost" size="sm" onClick={() => setIsGroupExpanded((prev) => !prev)}>
                                    {isGroupExpanded ? '접기' : '펼치기'}
                                </Button>
                                <input
                                    className="integration-toggle"
                                    type="checkbox"
                                    checked={toggles.groupAccount}
                                    onChange={() => handleToggle('groupAccount')}
                                />
                            </div>
                        </div>

                        {isGroupExpanded && (
                            <div className="integration-stack">
                                {displayedMeetings.map((meeting) => (
                                    <div key={meeting.meetingId} className="integration-toggle-row">
                                        <div className="integration-toggle-row__text">
                                            <strong>{meeting.title}</strong>
                                            <span className="integration-muted">모임별 알림은 로컬 상태로만 유지됩니다.</span>
                                        </div>
                                        <input
                                            className="integration-toggle"
                                            type="checkbox"
                                            checked={Boolean(groupToggles[meeting.meetingId]) && toggles.groupAccount}
                                            disabled={!toggles.groupAccount}
                                            onChange={() => handleGroupToggle(meeting.meetingId)}
                                        />
                                    </div>
                                ))}

                                {meetings.length > 3 && (
                                    <div className="integration-actions">
                                        <Button type="button" variant="ghost" size="sm" onClick={() => setIsGroupListExpanded((prev) => !prev)}>
                                            {isGroupListExpanded ? (
                                                <>접기 <ChevronUp size={16} /></>
                                            ) : (
                                                <>더보기 <ChevronDown size={16} /></>
                                            )}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="integration-toggle-row">
                            <div className="integration-toggle-row__text">
                                <strong>정산 알림</strong>
                                <span className="integration-muted">N빵 요청, 완료 알림 같은 흐름을 묶어서 표시합니다.</span>
                            </div>
                            <input
                                className="integration-toggle"
                                type="checkbox"
                                checked={toggles.splitBill}
                                onChange={() => handleToggle('splitBill')}
                            />
                        </div>
                    </div>
                </Card>

                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div>
                            <h2 className="integration-card__title">알림 기록</h2>
                            <p className="integration-card__description">실제 `/api/v1/notifications` 응답을 그대로 보여줍니다.</p>
                        </div>

                        {unreadCount > 0 && (
                            <Button type="button" variant="outline" size="sm" onClick={handleMarkAllAsRead}>
                                <CheckCheck size={16} />
                                모두 읽음
                            </Button>
                        )}
                    </div>

                    {isLoading && <div className="integration-note">알림 기록을 불러오는 중입니다.</div>}

                    {!isLoading && notifications.length === 0 && (
                        <div className="integration-empty">표시할 알림 기록이 없습니다.</div>
                    )}

                    {!isLoading && notifications.length > 0 && (
                        <div className="integration-list">
                            {displayedNotifications.map((notification) => {
                                const meta = getNotificationMeta(notification.type);

                                return (
                                    <div key={notification.notificationId} className="integration-list-item">
                                        <div className="integration-list-item__content">
                                            <div className="integration-inline">
                                                <span className="integration-chip" style={{ color: meta.color }}>
                                                    {meta.label}
                                                </span>
                                                {!notification.isRead && (
                                                    <span className="integration-chip integration-chip--warning">읽지 않음</span>
                                                )}
                                            </div>
                                            <strong className="integration-list-item__title">{notification.title}</strong>
                                            <span className="integration-list-item__meta">{notification.body}</span>
                                            <span className="integration-list-item__meta">
                                                {formatDateTime(notification.createdAt)}
                                            </span>
                                        </div>
                                        <div className="integration-actions">
                                            {!notification.isRead && (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleMarkAsRead(notification.notificationId)}
                                                >
                                                    <Check size={16} />
                                                    읽음
                                                </Button>
                                            )}
                                            {notification.targetUrl && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => navigate(notification.targetUrl)}
                                                >
                                                    이동
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {notifications.length > 5 && (
                        <div className="integration-actions">
                            <Button type="button" variant="ghost" onClick={() => setIsExpanded((prev) => !prev)}>
                                {isExpanded ? (
                                    <>접기 <ChevronUp size={16} /></>
                                ) : (
                                    <>더보기 <ChevronDown size={16} /></>
                                )}
                            </Button>
                        </div>
                    )}
                </Card>
            </div>
        </PageShell>
    );
};

export default PushNotificationPage;
