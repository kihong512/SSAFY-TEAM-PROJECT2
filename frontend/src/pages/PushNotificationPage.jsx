import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Bell, Menu, ChevronDown, ChevronUp } from 'lucide-react';
import './PushNotificationPage.css';

const PushNotificationPage = () => {
    const navigate = useNavigate();

    // Toggles state
    const [toggles, setToggles] = useState({
        personalAccount: true,
        groupAccount: true,
        splitBill: true
    });

    const [isGroupExpanded, setIsGroupExpanded] = useState(false);
    const [isGroupListExpanded, setIsGroupListExpanded] = useState(false);
    const [groupToggles, setGroupToggles] = useState([
        { id: 1, name: '가족 모임 통장', enabled: true },
        { id: 2, name: '동기방 회식 곗돈', enabled: true },
        { id: 3, name: '제주도 여행 프로젝트', enabled: false },
        { id: 4, name: '독서 모임 정산', enabled: true },
        { id: 5, name: '룸메이트 생활비', enabled: true },
        { id: 6, name: '헬스장 PT N빵', enabled: false },
    ]);

    const displayedGroupToggles = isGroupListExpanded ? groupToggles : groupToggles.slice(0, 3);

    const handleGroupToggle = (id) => {
        setGroupToggles(prev => {
            const newToggles = prev.map(g => g.id === id ? { ...g, enabled: !g.enabled } : g);
            
            // Check if all groups are enabled/disabled to sync parent toggle
            const allEnabled = newToggles.every(g => g.enabled);
            const allDisabled = newToggles.every(g => !g.enabled);
            
            if (allEnabled) {
                setToggles(t => ({ ...t, groupAccount: true }));
            } else if (allDisabled) {
                setToggles(t => ({ ...t, groupAccount: false }));
            }
            
            return newToggles;
        });
    };

    const handleToggle = (key) => {
        setToggles(prev => {
            const newState = !prev[key];
            
            // Sync all group toggles when parent is clicked
            if (key === 'groupAccount') {
                setGroupToggles(groups => groups.map(g => ({ ...g, enabled: newState })));
            }
            
            return { ...prev, [key]: newState };
        });
    };

    // Mock Notifications
    const mockNotifications = [
        { id: 1, type: 'split', amount: '15,000', title: 'N빵 요청', desc: '남정연 님이 점심 식대 N빵을 요청했어요', date: '2026.03.16 10:20' },
        { id: 2, type: 'deposit', amount: '50,000', title: '입금', desc: '원영서 -> 내 통장', date: '2026.03.15 15:30' },
        { id: 3, type: 'payment', amount: '45,000', title: '결제', desc: '이마트 (가족 모임 통장)', date: '2026.03.14 09:15' },
        { id: 4, type: 'split', amount: '23,000', title: 'N빵 완료', desc: '구동엽 님과의 회식비 정산이 완료되었어요', date: '2026.03.13 20:00' },
        { id: 5, type: 'deposit', amount: '15,000', title: '입금', desc: '유현진 -> 내 통장', date: '2026.03.13 18:40' },
        { id: 6, type: 'deposit', amount: '100,000', title: '입금', desc: '민기홍 -> 내 통장', date: '2026.03.10 10:00' },
        { id: 7, type: 'deposit', amount: '30,000', title: '입금', desc: '김륜아 -> 내 통장', date: '2026.03.09 19:30' },
    ];

    const [isExpanded, setIsExpanded] = useState(false);
    const displayedNotifications = isExpanded ? mockNotifications : mockNotifications.slice(0, 5);

    return (
        <div className="push-page-container">
            {/* Header */}
            <header className="detail-header">
                <div className="push-header-back" onClick={() => navigate(-1)}>
                    <ChevronLeft size={20} />
                    <span>뒤로</span>
                </div>
                <div className="header-actions">
                    <button className="icon-btn-sm"><Bell size={20} /></button>
                    <button className="icon-btn-sm"><Menu size={20} /></button>
                </div>
            </header>

            <div className="push-content">
                <h2 className="content-title">푸시 알림</h2>

                {/* Settings Section */}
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
                            <div className="push-item-content" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }} onClick={() => setIsGroupExpanded(!isGroupExpanded)}>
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
                                {displayedGroupToggles.map(group => (
                                    <div key={group.id} className="push-sub-settings-item">
                                        <div className="push-item-content">
                                            <h4>{group.name}</h4>
                                        </div>
                                        <label className="push-toggle-switch sub-switch">
                                            <input 
                                                type="checkbox" 
                                                checked={group.enabled} 
                                                onChange={() => handleGroupToggle(group.id)} 
                                                disabled={!toggles.groupAccount} 
                                            />
                                            <span className="push-slider round"></span>
                                        </label>
                                    </div>
                                ))}
                                {groupToggles.length > 3 && (
                                    <button 
                                        onClick={() => setIsGroupListExpanded(!isGroupListExpanded)}
                                        className="group-list-more-btn"
                                    >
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
                                <h4>N빵하기 알림</h4>
                                <p>N빵 요청 및 정산 완료 알림</p>
                            </div>
                            <label className="push-toggle-switch">
                                <input type="checkbox" checked={toggles.splitBill} onChange={() => handleToggle('splitBill')} />
                                <span className="push-slider round"></span>
                            </label>
                        </div>
                    </div>
                </section>

                {/* History Section */}
                <section className="push-history-section">
                    <h3 className="section-subtitle">알림 내역</h3>
                    <div className="notification-list">
                        {displayedNotifications.map(notification => (
                            <div key={notification.id} className="notification-card">
                                <div className="noti-header">
                                    <span className={`noti-type type-${notification.type}`}>{notification.title}</span>
                                    <span className="noti-date">{notification.date}</span>
                                </div>
                                <div className="noti-amount">{notification.amount}원</div>
                                <div className="noti-desc">{notification.desc}</div>
                            </div>
                        ))}
                    </div>

                    {mockNotifications.length > 5 && (
                        <div className="show-more-container">
                            <button className="show-more-btn" onClick={() => setIsExpanded(!isExpanded)}>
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
