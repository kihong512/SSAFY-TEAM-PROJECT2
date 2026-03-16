import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    Menu, X, Settings, UserPlus, CreditCard, 
    BookOpen, BarChart3, BellRing, Share2, 
    RefreshCw, Bell, HelpCircle, LogOut,
    ChevronRight, Info
} from 'lucide-react';
import './GroupContextMenu.css';

const GroupContextMenu = ({ 
    iconColor = '#333', 
    iconSize = 20,
    groupId = null,
    groupName = '',
    isLeader = false,
    extraActions = [] // { label, icon, onClick }
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef(null);
    const navigate = useNavigate();

    const toggleMenu = (e) => {
        e.stopPropagation();
        setIsOpen(!isOpen);
    };

    const closeMenu = () => setIsOpen(false);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                closeMenu();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    const handleNavigate = (path) => {
        navigate(path);
        closeMenu();
    };

    // Group-specific menu items
    const groupItems = [
        { 
            label: '멤버 초대', 
            icon: <UserPlus size={18} />, 
            onClick: () => console.log('Invite Member') 
        },
        { 
            label: '자동이체 설정', 
            icon: <CreditCard size={18} />, 
            onClick: () => handleNavigate('/profile/auto-transfer/setup') 
        },
        { 
            label: '모임 설정/관리', 
            icon: <Settings size={18} />, 
            onClick: () => handleNavigate(`/groups/${groupId}/settings`) 
        },
        { 
            label: '모임 탈퇴', 
            icon: <LogOut size={18} />, 
            isDanger: true,
            onClick: () => alert('모임에서 탈퇴하시겠습니까?') 
        },
    ];

    // Global menu items
    const globalItems = [
        { 
            label: '알림 설정', 
            icon: <Bell size={18} />, 
            onClick: () => handleNavigate('/profile') 
        },
        { 
            label: 'FAQ / 고객센터', 
            icon: <HelpCircle size={18} />, 
            onClick: () => console.log('Support Center') 
        },
        { 
            label: '로그아웃', 
            icon: <LogOut size={18} />, 
            isDanger: true,
            onClick: () => handleNavigate('/login') 
        },
    ];

    return (
        <div className="group-context-menu-container" ref={menuRef}>
            <button 
                className={`icon-btn-sm context-menu-trigger ${isOpen ? 'active' : ''}`} 
                onClick={toggleMenu}
                aria-label="메뉴"
            >
                <Menu size={iconSize} color={iconColor} />
            </button>

            {isOpen && (
                <div className="context-menu-dropdown animate-dropdown">
                    {groupId ? (
                        <div className="group-context-section">
                            <div className="menu-header">
                                <Info size={16} className="header-icon" />
                                <span className="group-context-name">{groupName || '모임 정보'}</span>
                            </div>
                            <div className="menu-divider"></div>
                            
                            {/* Page Specific Actions (Extra) */}
                            {extraActions.length > 0 && (
                                <>
                                    <div className="extra-actions-section">
                                        {extraActions.map((action, idx) => (
                                            <div 
                                                key={`extra-${idx}`} 
                                                className="menu-item extra-item"
                                                onClick={() => { action.onClick(); closeMenu(); }}
                                            >
                                                <span className="menu-icon">{action.icon || <Share2 size={18} />}</span>
                                                <span className="menu-label">{action.label}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="menu-divider"></div>
                                </>
                            )}

                            {/* Standard Group Actions (Non-danger) */}
                            <div className="standard-actions-section">
                                {groupItems.filter(item => !item.isDanger).map((item, idx) => (
                                    <div 
                                        key={`group-${idx}`} 
                                        className="menu-item"
                                        onClick={item.onClick}
                                    >
                                        <span className="menu-icon">{item.icon}</span>
                                        <span className="menu-label">{item.label}</span>
                                        <ChevronRight size={14} className="arrow-icon" />
                                    </div>
                                ))}
                            </div>

                            <div className="menu-divider"></div>

                            {/* Standard Global Actions (Non-danger) */}
                            <div className="standard-actions-section">
                                {globalItems.filter(item => item.label !== '알림 설정' && !item.isDanger).map((item, idx) => (
                                    <div 
                                        key={`global-in-group-${idx}`} 
                                        className="menu-item"
                                        onClick={item.onClick}
                                    >
                                        <span className="menu-icon">{item.icon}</span>
                                        <span className="menu-label">{item.label}</span>
                                        <ChevronRight size={14} className="arrow-icon" />
                                    </div>
                                ))}
                            </div>

                            <div className="menu-divider"></div>

                            {/* Danger Actions Grouped (Leave Group + Logout) */}
                            <div className="danger-actions-section">
                                {[
                                    ...groupItems.filter(item => item.isDanger),
                                    ...globalItems.filter(item => item.isDanger)
                                ].map((item, idx) => (
                                    <div 
                                        key={`danger-${idx}`} 
                                        className="menu-item danger"
                                        onClick={item.onClick}
                                    >
                                        <span className="menu-icon">{item.icon}</span>
                                        <span className="menu-label">{item.label}</span>
                                        <ChevronRight size={14} className="arrow-icon" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="global-context-section">
                            <div className="menu-header">
                                <span className="global-context-label">메뉴</span>
                            </div>
                            <div className="menu-divider"></div>
                            
                            {/* Global Items (Non-danger) */}
                            <div className="standard-actions-section">
                                {globalItems.filter(item => !item.isDanger).map((item, idx) => (
                                    <div 
                                        key={`global-${idx}`} 
                                        className="menu-item"
                                        onClick={item.onClick}
                                    >
                                        <span className="menu-icon">{item.icon}</span>
                                        <span className="menu-label">{item.label}</span>
                                        <ChevronRight size={14} className="arrow-icon" />
                                    </div>
                                ))}
                            </div>

                            <div className="menu-divider"></div>

                            {/* Global Danger Items (Logout) */}
                            <div className="danger-actions-section">
                                {globalItems.filter(item => item.isDanger).map((item, idx) => (
                                    <div 
                                        key={`global-danger-${idx}`} 
                                        className="menu-item danger"
                                        onClick={item.onClick}
                                    >
                                        <span className="menu-icon">{item.icon}</span>
                                        <span className="menu-label">{item.label}</span>
                                        <ChevronRight size={14} className="arrow-icon" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default GroupContextMenu;
