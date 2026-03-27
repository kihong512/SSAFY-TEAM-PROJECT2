import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronDown, ChevronUp, Check, CheckCheck } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import { getMeetings } from '../api/meetings';
import {
    getNotifications,
    markAllNotificationsAsRead,
    markNotificationAsRead,
} from '../api/notifications';
import { formatDateTime } from '../lib/formatters';
import { getNotificationMeta, resolveNotificationTarget } from '../lib/notifications';
import './PushNotificationPage.css';

function getNotificationCardType(type) {
    if (['DUES_PAID', 'TRANSFER', 'REMITTANCE', 'AUTO_TRANSFER_SUCCESS'].includes(type)) return 'deposit';
    if (['MOIM_PAID', 'CARD_ISSUED', 'MERCHANT_PAYMENT'].includes(type)) return 'payment';
    if (['DUES_REQUEST', 'SETTLEMENT', 'PHOTO_REQUEST'].includes(type)) return 'split';
    if (['OVERDUE', 'AUTO_TRANSFER_FAIL'].includes(type)) return 'cancel';
    return 'withdraw';
}

function extractAmountText(notification, fallback) {
    const source = `${notification.title || ''} ${notification.body || ''}`;
    const match = source.match(/₩?\s?([\d,]+)/);

    if (match?.[1]) {
        return `${match[1]}원`;
    }

    return fallback;
}

const PushNotificationPage = () => {
    const navigate = useNavigate();
    const [toggles, setToggles] = useState({
        personalAccount: true,
        groupAccount: true,
        splitBill: true,
    });
    const [isGroupExpanded, setIsGroupExpanded] = useState(false);
    const [isGroupListExpanded, setIsGroupListExpanded] = useState(false);
    const [groupToggles, setGroupToggles] = useState({});
    const [notifications, setNotifications] = useState([]);
    const [meetings, setMeetings] = useState([]);
    const [isExpanded, setIsExpanded] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');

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

    const displayedGroupToggles = useMemo(
        () => (isGroupListExpanded ? meetings : meetings.slice(0, 3)),
        [isGroupListExpanded, meetings],
    );

    const displayedNotifications = useMemo(
        () => (isExpanded ? notifications : notifications.slice(0, 3)),
        [isExpanded, notifications],
    );

    const handleGroupToggle = (meetingId) => {
        setGroupToggles((prev) => {
            const nextToggles = {
                ...prev,
                [meetingId]: !prev[meetingId],
            };
            const values = Object.values(nextToggles);

            if (values.length > 0) {
                if (values.every(Boolean)) {
                    setToggles((current) => ({ ...current, groupAccount: true }));
                } else if (values.every((value) => !value)) {
                    setToggles((current) => ({ ...current, groupAccount: false }));
                }
            }

            return nextToggles;
        });
    };

    const handleToggle = (key) => {
        setToggles((prev) => {
            const nextValue = !prev[key];

            if (key === 'groupAccount') {
                setGroupToggles((groups) =>
                    Object.keys(groups).reduce((accumulator, meetingId) => {
                        accumulator[meetingId] = nextValue;
                        return accumulator;
                    }, {}),
                );
            }

            return { ...prev, [key]: nextValue };
        });
    };

    const handleMarkAsRead = async (notificationId, event) => {
        event?.stopPropagation();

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

    const handleNotificationClick = async (notification) => {
        if (!notification.isRead) {
            await handleMarkAsRead(notification.notificationId);
        }

        navigate(resolveNotificationTarget(notification));
    };

    const handleNotificationKeyDown = (event, notification) => {
        if (event.key !== 'Enter' && event.key !== ' ') {
            return;
        }

        event.preventDefault();
        handleNotificationClick(notification);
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
        <div className="push-page-container">
            <header className="detail-header">
                <div className="push-header-back" onClick={() => navigate(-1)}>
                    <ChevronLeft size={20} />
                    <span>뒤로</span>
                </div>
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu />
                </div>
            </header>

            <div className="push-content">
                <h2 className="content-title">푸시 알림</h2>
                {errorMessage && <p className="push-error-message">{errorMessage}</p>}

                <section className="push-settings-section">
                    <h3 className="section-subtitle">알림 설정</h3>
                    <div className="push-settings-list">
                        <div className="push-settings-item border-bottom">
                            <div className="push-item-content">
                                <h4>내 통장 입출금 내역</h4>
                                <p>내 통장의 입금, 출금, 결제 알림</p>
                            </div>
                            <label className="push-toggle-switch">
                                <input type="checkbox" checked={toggles.personalAccount} onChange={() => handleToggle('personalAccount')} />
                                <span className="push-slider round"></span>
                            </label>
                        </div>

                        <div className={`push-settings-item ${isGroupExpanded ? '' : 'border-bottom'}`}>
                            <div
                                className="push-item-content"
                                style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}
                                onClick={() => setIsGroupExpanded((prev) => !prev)}
                            >
                                <div style={{ flex: 1 }}>
                                    <h4>참여 중인 모임 입출금 내역</h4>
                                    <p>모임 통장의 결제 및 내역 알림</p>
                                </div>
                                <div style={{ color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', marginRight: '8px' }}>
                                    {isGroupExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                </div>
                            </div>
                            <label className="push-toggle-switch">
                                <input type="checkbox" checked={toggles.groupAccount} onChange={() => handleToggle('groupAccount')} />
                                <span className="push-slider round"></span>
                            </label>
                        </div>

                        {isGroupExpanded && (
                            <div className="push-sub-settings-list border-bottom">
                                {displayedGroupToggles.map((group) => (
                                    <div key={group.meetingId} className="push-sub-settings-item">
                                        <div className="push-item-content">
                                            <h4>{group.title}</h4>
                                        </div>
                                        <label className="push-toggle-switch sub-switch">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(groupToggles[group.meetingId]) && toggles.groupAccount}
                                                onChange={() => handleGroupToggle(group.meetingId)}
                                                disabled={!toggles.groupAccount}
                                            />
                                            <span className="push-slider round"></span>
                                        </label>
                                    </div>
                                ))}

                                {meetings.length > 3 && (
                                    <button type="button" onClick={() => setIsGroupListExpanded((prev) => !prev)} className="group-list-more-btn">
                                        {isGroupListExpanded ? (
                                            <span className="toggle-anim-wrapper is-up" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                접기 <ChevronUp size={16} />
                                            </span>
                                        ) : (
                                            <span className="toggle-anim-wrapper is-down" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                더보기 <ChevronDown size={16} />
                                            </span>
                                        )}
                                    </button>
                                )}
                            </div>
                        )}

                        <div className="push-settings-item border-none">
                            <div className="push-item-content">
                                <h4>정산하기 알림</h4>
                                <p>정산 요청 및 완료 알림</p>
                            </div>
                            <label className="push-toggle-switch">
                                <input type="checkbox" checked={toggles.splitBill} onChange={() => handleToggle('splitBill')} />
                                <span className="push-slider round"></span>
                            </label>
                        </div>
                    </div>
                </section>

                <section className="push-history-section">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                        <h3 className="section-subtitle">알림 내역</h3>
                        {notifications.some((notification) => !notification.isRead) && (
                            <button
                                type="button"
                                className="group-list-more-btn"
                                style={{ width: 'auto', padding: '10px 14px', border: '1px solid var(--color-border)', borderRadius: '999px' }}
                                onClick={handleMarkAllAsRead}
                            >
                                <CheckCheck size={16} />
                                모두 읽음
                            </button>
                        )}
                    </div>

                    {isLoading && (
                        <div className="notification-list">
                            <div className="notification-card">
                                <div className="noti-desc">알림 내역을 불러오는 중입니다.</div>
                            </div>
                        </div>
                    )}

                    {!isLoading && notifications.length === 0 && (
                        <div className="notification-list">
                            <div className="notification-card">
                                <div className="noti-desc">표시할 알림이 없습니다.</div>
                            </div>
                        </div>
                    )}

                    {!isLoading && notifications.length > 0 && (
                        <div className="notification-list">
                            {displayedNotifications.map((notification) => {
                                const meta = getNotificationMeta(notification.type);
                                const amountText = extractAmountText(notification, meta.label);
                                const typeClassName = getNotificationCardType(notification.type);

                                return (
                                    <div
                                        key={notification.notificationId}
                                        className="notification-card"
                                        onClick={() => handleNotificationClick(notification)}
                                        onKeyDown={(event) => handleNotificationKeyDown(event, notification)}
                                        role="button"
                                        tabIndex={0}
                                    >
                                        <div className="noti-header">
                                            <span className={`noti-type type-${typeClassName}`}>{meta.label}</span>
                                            <span className="noti-date">{formatDateTime(notification.createdAt)}</span>
                                        </div>
                                        <div className="noti-amount">{amountText}</div>
                                        <div className="noti-desc">{notification.body}</div>
                                        {!notification.isRead && (
                                            <button
                                                type="button"
                                                className="group-list-more-btn"
                                                style={{ width: 'auto', marginTop: '12px', padding: '8px 12px', borderTop: 'none' }}
                                                onClick={(event) => handleMarkAsRead(notification.notificationId, event)}
                                            >
                                                <Check size={16} />
                                                읽음 처리
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {notifications.length > 3 && (
                        <div className="show-more-container">
                            <button className="show-more-btn" type="button" onClick={() => setIsExpanded((prev) => !prev)}>
                                {isExpanded ? (
                                    <span className="toggle-anim-wrapper is-up" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        접기 <ChevronUp size={16} />
                                    </span>
                                ) : (
                                    <span className="toggle-anim-wrapper is-down" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        더보기 <ChevronDown size={16} />
                                    </span>
                                )}
                            </button>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default PushNotificationPage;
