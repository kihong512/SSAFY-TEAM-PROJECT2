import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Menu,
    Settings,
    UserPlus,
    CreditCard,
    Bell,
    HelpCircle,
    LogOut,
    ChevronRight,
    Info,
    Share2,
} from 'lucide-react';
import { useAuth } from '../../auth/useAuth';
import './GroupContextMenu.css';

const GroupContextMenu = ({
    iconColor = '#333',
    iconSize = 20,
    groupId = null,
    groupName = '',
    extraActions = [],
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef(null);
    const navigate = useNavigate();
    const { logout } = useAuth();

    const toggleMenu = (event) => {
        event.stopPropagation();
        setIsOpen((prev) => !prev);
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

    const handleNotReady = (message) => {
        window.alert(message);
        closeMenu();
    };

    const handleLogout = async () => {
        try {
            await logout();
        } finally {
            closeMenu();
            navigate('/login', { replace: true });
        }
    };

    const groupItems = [
        {
            label: '멤버 초대',
            icon: <UserPlus size={18} />,
            onClick: () => handleNotReady('초대 코드는 모임 상세 화면에서 복사해서 사용할 수 있습니다.'),
        },
        {
            label: '자동이체 설정',
            icon: <CreditCard size={18} />,
            onClick: () => handleNavigate('/profile/auto-transfer/setup'),
        },
        {
            label: '모임 설정/관리',
            icon: <Settings size={18} />,
            onClick: () => handleNotReady('모임 설정 화면은 아직 준비 중입니다.'),
        },
        {
            label: '모임 탈퇴',
            icon: <LogOut size={18} />,
            isDanger: true,
            onClick: () => handleNotReady('모임 탈퇴 API는 아직 연결되지 않았습니다.'),
        },
    ];

    const globalItems = [
        {
            label: '알림 설정',
            icon: <Bell size={18} />,
            onClick: () => handleNavigate('/profile/push-history'),
        },
        {
            label: 'FAQ / 고객센터',
            icon: <HelpCircle size={18} />,
            onClick: () => handleNotReady('고객센터 연결은 아직 준비 중입니다.'),
        },
        {
            label: '로그아웃',
            icon: <LogOut size={18} />,
            isDanger: true,
            onClick: handleLogout,
        },
    ];

    const renderMenuItem = (item, key, isDanger = false) => (
        <div
            key={key}
            className={`menu-item ${isDanger ? 'danger' : ''}`}
            onClick={item.onClick}
        >
            <span className="menu-icon">{item.icon}</span>
            <span className="menu-label">{item.label}</span>
            <ChevronRight size={14} className="arrow-icon" />
        </div>
    );

    return (
        <div className="group-context-menu-container" ref={menuRef}>
            <button
                className={`icon-btn-sm context-menu-trigger ${isOpen ? 'active' : ''}`}
                onClick={toggleMenu}
                aria-label="메뉴"
                type="button"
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

                            {extraActions.length > 0 && (
                                <>
                                    <div className="extra-actions-section">
                                        {extraActions.map((action, index) => (
                                            <div
                                                key={`extra-${index}`}
                                                className="menu-item extra-item"
                                                onClick={() => {
                                                    action.onClick();
                                                    closeMenu();
                                                }}
                                            >
                                                <span className="menu-icon">{action.icon || <Share2 size={18} />}</span>
                                                <span className="menu-label">{action.label}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="menu-divider"></div>
                                </>
                            )}

                            <div className="standard-actions-section">
                                {groupItems.filter((item) => !item.isDanger).map((item, index) =>
                                    renderMenuItem(item, `group-${index}`),
                                )}
                            </div>

                            <div className="menu-divider"></div>

                            <div className="standard-actions-section">
                                {globalItems.filter((item) => !item.isDanger).map((item, index) =>
                                    renderMenuItem(item, `global-${index}`),
                                )}
                            </div>

                            <div className="menu-divider"></div>

                            <div className="danger-actions-section">
                                {[...groupItems, ...globalItems]
                                    .filter((item) => item.isDanger)
                                    .map((item, index) => renderMenuItem(item, `danger-${index}`, true))}
                            </div>
                        </div>
                    ) : (
                        <div className="global-context-section">
                            <div className="menu-header">
                                <span className="global-context-label">메뉴</span>
                            </div>
                            <div className="menu-divider"></div>

                            <div className="standard-actions-section">
                                {globalItems.filter((item) => !item.isDanger).map((item, index) =>
                                    renderMenuItem(item, `default-${index}`),
                                )}
                            </div>

                            <div className="menu-divider"></div>

                            <div className="danger-actions-section">
                                {globalItems
                                    .filter((item) => item.isDanger)
                                    .map((item, index) => renderMenuItem(item, `default-danger-${index}`, true))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default GroupContextMenu;
