import React, { useState, useRef, useEffect } from 'react';
import { Bell, X, Check, CheckCheck } from 'lucide-react';
import './NotificationDropdown.css';

// 알림 타입별 색상 및 라벨 매핑 (이모지 제거됨)
const NOTIFICATION_META = {
    MEETING_INVITE: { label: '모임 초대', color: '#6366f1' },
    DUES_REQUEST: { label: '회비 요청', color: '#f59e0b' },
    DUES_PAID: { label: '회비 납부 완료', color: '#10b981' },
    OVERDUE: { label: '연체 알림', color: '#ef4444' },
    SETTLEMENT: { label: '정산 완료', color: '#8b5cf6' },
    PHOTO_REQUEST: { label: '사진 요청', color: '#ec4899' },
    AUTO_TRANSFER_SUCCESS: { label: '자동이체 성공', color: '#10b981' },
    AUTO_TRANSFER_FAIL: { label: '자동이체 실패', color: '#ef4444' },
    DOCK_CHOCK: { label: '독촉 알림', color: '#f97316' },
    MOIM_PAID: { label: '모임 결제', color: '#3b82f6' },
    TRANSFER: { label: '송금', color: '#06b6d4' },
    NEW_MEMBER: { label: '새 멤버', color: '#a855f7' },
    CARD_ISSUED: { label: '카드 발급', color: '#f43f5e' },
};

// 목업 알림 데이터
const MOCK_NOTIFICATIONS = [
    {
        id: 1,
        type: 'MEETING_INVITE',
        title: '모임 초대가 도착했어요',
        body: '한강 나들이 모임에 초대받았습니다.',
        time: '방금 전',
        isRead: false,
    },
    {
        id: 2,
        type: 'DUES_REQUEST',
        title: '회비 납부 요청',
        body: '회사 동기들 방배동 모임 회비 ₩50,000 요청이 도착했습니다.',
        time: '5분 전',
        isRead: false,
    },
    {
        id: 3,
        type: 'DUES_PAID',
        title: '회비 납부 완료',
        body: '박준서님이 ₩30,000을 납부했습니다.',
        time: '1시간 전',
        isRead: false,
    },
    {
        id: 4,
        type: 'AUTO_TRANSFER_SUCCESS',
        title: '자동이체 성공',
        body: '이번 달 자동이체 ₩100,000이 성공적으로 처리됐습니다.',
        time: '2시간 전',
        isRead: true,
    },
    {
        id: 5,
        type: 'SETTLEMENT',
        title: '정산이 완료됐어요',
        body: '주말 풋살 모임 정산이 완료됐습니다.',
        time: '어제',
        isRead: true,
    },
    {
        id: 6,
        type: 'OVERDUE',
        title: '연체 알림',
        body: '회비 납부 기한이 지났습니다. 빠른 납부 부탁드립니다.',
        time: '2일 전',
        isRead: true,
    },
];

const NotificationDropdown = ({ iconColor, iconSize = 20, triggerClassName = "" }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS);
    const dropdownRef = useRef(null);

    const unreadCount = notifications.filter(n => !n.isRead).length;

    // 외부 클릭 시 닫기
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    const handleToggle = (e) => {
        e.stopPropagation();
        setIsOpen(prev => !prev);
    };

    const markAsRead = (id) => {
        setNotifications(prev =>
            prev.map(n => n.id === id ? { ...n, isRead: true } : n)
        );
    };

    const markAllAsRead = () => {
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    };

    const deleteNotification = (id, e) => {
        e.stopPropagation();
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    return (
        <div className="notif-wrapper" ref={dropdownRef}>
            {/* Bell 버튼 */}
            <button
                className={`icon-btn-sm notif-bell-btn ${triggerClassName} ${isOpen ? 'active' : ''}`}
                onClick={handleToggle}
                aria-label="알림"
            >
                <Bell size={iconSize} color={iconColor} />
                {unreadCount > 0 && (
                    <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                )}
            </button>

            {/* 드롭다운 패널 */}
            {isOpen && (
                <div className="notif-panel">
                    {/* 헤더 */}
                    <div className="notif-panel-header">
                        <span className="notif-panel-title">
                            알림
                            {unreadCount > 0 && (
                                <span className="notif-unread-pill">{unreadCount}</span>
                            )}
                        </span>
                        {unreadCount > 0 && (
                            <button className="notif-mark-all" onClick={markAllAsRead}>
                                <CheckCheck size={14} />
                                모두 읽음
                            </button>
                        )}
                    </div>

                    {/* 알림 목록 */}
                    <div className="notif-list">
                        {notifications.length === 0 ? (
                            <div className="notif-empty">
                                <p>새로운 알림이 없어요</p>
                            </div>
                        ) : (
                            notifications.map(notif => {
                                const meta = NOTIFICATION_META[notif.type] || { label: '알림', color: '#6b7280' };
                                return (
                                    <div
                                        key={notif.id}
                                        className={`notif-item ${notif.isRead ? 'read' : 'unread'}`}
                                        onClick={() => markAsRead(notif.id)}
                                    >
                                        {/* 텍스트 영역 (이모티콘 아이콘 삭제됨) */}
                                        <div className="notif-content">
                                            <div className="notif-item-header">
                                                <span className="notif-type-label" style={{ color: meta.color }}>
                                                    {meta.label}
                                                </span>
                                                <span className="notif-time">{notif.time}</span>
                                            </div>
                                            <p className="notif-title">{notif.title}</p>
                                            <p className="notif-body">{notif.body}</p>
                                        </div>

                                        {/* 오른쪽 버튼들 */}
                                        <div className="notif-actions">
                                            {!notif.isRead && (
                                                <button
                                                    className="notif-read-btn"
                                                    onClick={(e) => { e.stopPropagation(); markAsRead(notif.id); }}
                                                    title="읽음 처리"
                                                >
                                                    <Check size={12} />
                                                </button>
                                            )}
                                            <button
                                                className="notif-delete-btn"
                                                onClick={(e) => deleteNotification(notif.id, e)}
                                                title="삭제"
                                            >
                                                <X size={12} />
                                            </button>
                                        </div>

                                        {/* 읽지 않은 표시 점 */}
                                        {!notif.isRead && <span className="notif-dot" style={{ background: meta.color }} />}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationDropdown;
