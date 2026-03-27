import React, { useEffect, useRef, useState } from 'react';
import { Bell, Check, CheckCheck, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
    deleteNotification,
    getNotifications,
    markAllNotificationsAsRead,
    markNotificationAsRead,
} from '../../api/notifications';
import { formatRelativeTime } from '../../lib/formatters';
import { getNotificationMeta, resolveNotificationTarget } from '../../lib/notifications';
import './NotificationDropdown.css';

const emptyList = [];

const NotificationDropdown = ({ iconColor, iconSize = 20, triggerClassName = '' }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState(emptyList);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const dropdownRef = useRef(null);
    const hasFetchedRef = useRef(false);
    const navigate = useNavigate();

    const unreadCount = notifications.filter((notification) => !notification.isRead).length;

    useEffect(() => {
        let isMounted = true;

        async function loadNotifications() {
            setIsLoading(true);
            setErrorMessage('');

            try {
                const response = await getNotifications();
                if (isMounted) {
                    setNotifications(Array.isArray(response) ? response : emptyList);
                    hasFetchedRef.current = true;
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '알림을 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        if (isOpen || !hasFetchedRef.current) {
            loadNotifications();
        }

        return () => {
            isMounted = false;
        };
    }, [isOpen]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    const handleToggle = (event) => {
        event.stopPropagation();
        setIsOpen((prev) => !prev);
    };

    const handleMarkAsRead = async (notificationId, event) => {
        event?.stopPropagation();

        const previousNotifications = notifications;
        setNotifications((prev) =>
            prev.map((notification) => (
                notification.notificationId === notificationId
                    ? { ...notification, isRead: true }
                    : notification
            )),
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

    const handleDeleteNotification = async (notificationId, event) => {
        event.stopPropagation();

        const previousNotifications = notifications;
        setNotifications((prev) =>
            prev.filter((notification) => notification.notificationId !== notificationId),
        );

        try {
            await deleteNotification(notificationId);
        } catch (error) {
            setNotifications(previousNotifications);
            setErrorMessage(error.message || '알림을 삭제하지 못했습니다.');
        }
    };

    const handleNotificationClick = async (notification) => {
        if (!notification.isRead) {
            await handleMarkAsRead(notification.notificationId);
        }

        navigate(resolveNotificationTarget(notification));
        setIsOpen(false);
    };

    return (
        <div className="notif-wrapper" ref={dropdownRef}>
            <button
                className={`icon-btn-sm notif-bell-btn ${triggerClassName} ${isOpen ? 'active' : ''}`}
                onClick={handleToggle}
                aria-label="알림"
                type="button"
            >
                <Bell size={iconSize} color={iconColor} />
                {unreadCount > 0 && (
                    <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                )}
            </button>

            {isOpen && (
                <div className="notif-panel">
                    <div className="notif-panel-header">
                        <span className="notif-panel-title">
                            알림
                            {unreadCount > 0 && (
                                <span className="notif-unread-pill">{unreadCount}</span>
                            )}
                        </span>
                        {unreadCount > 0 && (
                            <button className="notif-mark-all" onClick={handleMarkAllAsRead} type="button">
                                <CheckCheck size={14} />
                                모두 읽음
                            </button>
                        )}
                    </div>

                    <div className="notif-list">
                        {isLoading && (
                            <div className="notif-empty">
                                <p>알림을 불러오는 중입니다.</p>
                            </div>
                        )}

                        {!isLoading && errorMessage && (
                            <div className="notif-empty">
                                <p>{errorMessage}</p>
                            </div>
                        )}

                        {!isLoading && !errorMessage && notifications.length === 0 && (
                            <div className="notif-empty">
                                <p>새로운 알림이 없습니다.</p>
                            </div>
                        )}

                        {!isLoading && !errorMessage && notifications.map((notification) => {
                            const meta = getNotificationMeta(notification.type);

                            return (
                                <div
                                    key={notification.notificationId}
                                    className={`notif-item ${notification.isRead ? 'read' : 'unread'}`}
                                    onClick={() => handleNotificationClick(notification)}
                                >
                                    <div className="notif-status" aria-hidden="true">
                                        {notification.isRead ? (
                                            <span className="notif-dot-placeholder" />
                                        ) : (
                                            <span className="notif-dot" style={{ background: meta.color }} />
                                        )}
                                    </div>

                                    <div className="notif-content">
                                        <div className="notif-item-header">
                                            <span className="notif-type-label" style={{ color: meta.color }}>
                                                {meta.label}
                                            </span>
                                        </div>
                                        <p className="notif-title">{notification.title}</p>
                                        <p className="notif-body">{notification.body}</p>
                                    </div>

                                    <div className="notif-side">
                                        <span className="notif-time">
                                            {formatRelativeTime(notification.createdAt)}
                                        </span>
                                        <div className="notif-actions">
                                            {notification.isRead ? (
                                                <span className="notif-action-placeholder" aria-hidden="true" />
                                            ) : (
                                                <button
                                                    className="notif-read-btn"
                                                    onClick={(event) => handleMarkAsRead(notification.notificationId, event)}
                                                    aria-label="읽음 처리"
                                                    title="읽음 처리"
                                                    type="button"
                                                >
                                                    <Check size={12} />
                                                </button>
                                            )}
                                            <button
                                                className="notif-delete-btn"
                                                onClick={(event) => handleDeleteNotification(notification.notificationId, event)}
                                                aria-label="삭제"
                                                title="삭제"
                                                type="button"
                                            >
                                                <X size={12} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationDropdown;
