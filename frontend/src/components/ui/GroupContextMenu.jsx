import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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
import { getMeetingDetail } from '../../api/meetings';
import './GroupContextMenu.css';

const meetingContextCache = new Map();
const meetingContextPromiseCache = new Map();

function normalizeGroupId(value) {
    if (value == null) {
        return null;
    }

    const normalized = String(value).trim();
    if (!normalized) {
        return null;
    }

    const lowerCased = normalized.toLowerCase();
    if (['none', 'null', 'undefined'].includes(lowerCased)) {
        return null;
    }

    return normalized;
}

function resolveImmediateGroupContext(groupId, location) {
    const searchParams = new URLSearchParams(location.search);
    const state = location.state ?? {};

    return {
        groupId:
            normalizeGroupId(groupId)
            ?? normalizeGroupId(state.meetingId)
            ?? normalizeGroupId(state.groupId)
            ?? normalizeGroupId(searchParams.get('groupId')),
        groupName:
            typeof state.meetingTitle === 'string'
                ? state.meetingTitle
                : typeof state.groupName === 'string'
                    ? state.groupName
                    : '',
    };
}

function getStoredGroupId() {
    return (
        normalizeGroupId(window.localStorage.getItem('lastVisitedGroupId'))
        ?? normalizeGroupId(window.localStorage.getItem('lastViewedGroupId'))
    );
}

async function loadMeetingContext(groupId) {
    if (!groupId) {
        return null;
    }

    if (meetingContextCache.has(groupId)) {
        return meetingContextCache.get(groupId);
    }

    if (meetingContextPromiseCache.has(groupId)) {
        return meetingContextPromiseCache.get(groupId);
    }

    const request = getMeetingDetail(groupId)
        .then((response) => {
            const context = {
                groupId,
                groupName: response?.title || '',
                inviteCode: response?.inviteCode || null,
                role: response?.role || null,
            };

            meetingContextCache.set(groupId, context);
            meetingContextPromiseCache.delete(groupId);
            return context;
        })
        .catch((error) => {
            meetingContextPromiseCache.delete(groupId);
            throw error;
        });

    meetingContextPromiseCache.set(groupId, request);
    return request;
}

const GroupContextMenu = (props) => {
    const {
        iconColor = '#333',
        iconSize = 20,
        groupId = null,
        groupName = '',
        extraActions = [],
        inviteCode = null,
        disableAutoGroupContext = true,
    } = props;
    const [isOpen, setIsOpen] = useState(false);
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const [resolvedGroupContext, setResolvedGroupContext] = useState(null);
    const menuRef = useRef(null);
    const navigate = useNavigate();
    const location = useLocation();
    const { logout } = useAuth();

    const hasExplicitGroupIdProp = Object.prototype.hasOwnProperty.call(props, 'groupId');
    const immediateGroupContext = useMemo(
        () => resolveImmediateGroupContext(groupId, location),
        [groupId, location],
    );
    const hasExplicitEmptyGroupContext = hasExplicitGroupIdProp && !immediateGroupContext.groupId;

    const candidateGroupId = immediateGroupContext.groupId ?? (
        (disableAutoGroupContext || hasExplicitEmptyGroupContext) ? null : getStoredGroupId()
    );

    useEffect(() => {
        let isMounted = true;

        if (!candidateGroupId) {
            setResolvedGroupContext(null);
            return undefined;
        }

        loadMeetingContext(candidateGroupId)
            .then((context) => {
                if (isMounted) {
                    setResolvedGroupContext(context);
                }
            })
            .catch(() => {
                if (isMounted) {
                    setResolvedGroupContext(null);
                }
            });

        return () => {
            isMounted = false;
        };
    }, [candidateGroupId]);

    const effectiveGroupId = immediateGroupContext.groupId ?? resolvedGroupContext?.groupId ?? null;
    const effectiveGroupName = groupName.trim()
        || immediateGroupContext.groupName
        || resolvedGroupContext?.groupName
        || '';
    const effectiveInviteCode = inviteCode ?? resolvedGroupContext?.inviteCode ?? null;
    const effectiveGroupRole = resolvedGroupContext?.role ?? null;
    const hasGroupContext = Boolean(effectiveGroupId);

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

    useEffect(() => {
        if (!effectiveGroupId) {
            return;
        }

        window.localStorage.setItem('lastVisitedGroupId', String(effectiveGroupId));
        window.localStorage.setItem('lastViewedGroupId', String(effectiveGroupId));
    }, [effectiveGroupId]);

    useEffect(() => {
        if (!effectiveGroupId || !groupName.trim()) {
            return;
        }

        const cachedContext = meetingContextCache.get(effectiveGroupId) ?? {};
        meetingContextCache.set(effectiveGroupId, {
            ...cachedContext,
            groupId: effectiveGroupId,
            groupName: groupName.trim(),
            inviteCode: inviteCode ?? cachedContext.inviteCode ?? null,
            role: cachedContext.role ?? null,
        });
    }, [effectiveGroupId, groupName, inviteCode]);

    const handleNavigate = (path, options) => {
        navigate(path, options);
        closeMenu();
    };

    const handleNotReady = (message) => {
        window.alert(message);
        closeMenu();
    };

    const inviteLink = effectiveInviteCode
        ? `${window.location.origin}/join/${effectiveInviteCode}`
        : null;

    const handleCopyInviteCode = () => {
        if (!inviteLink) return;
        navigator.clipboard.writeText(inviteLink).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    const handleLogout = async () => {
        try {
            await logout();
        } finally {
            closeMenu();
            navigate('/login', { replace: true });
        }
    };

    const handleAutoTransferSetup = () => {
        if (!effectiveGroupId) {
            handleNavigate('/profile/auto-transfer/setup');
            return;
        }

        handleNavigate('/profile/auto-transfer/setup', {
            state: {
                preselectedGroupId: effectiveGroupId,
                preselectedGroupName: effectiveGroupName || '모임',
            },
        });
    };

    const handleManageGroup = () => {
        if (!effectiveGroupId) {
            handleNotReady('수정할 모임 정보가 없습니다.');
            return;
        }

        if (effectiveGroupRole && effectiveGroupRole !== 'OWNER') {
            handleNotReady('모임 설정은 모임장만 사용할 수 있습니다.');
            return;
        }

        handleNavigate(`/groups/${effectiveGroupId}/edit`);
    };

    const groupItems = [
        {
            label: '멤버 초대',
            actionId: 'invite-members',
            icon: <UserPlus size={18} />,
            onClick: () => {
                setIsInviteModalOpen(true);
                closeMenu();
            },
        },
        {
            label: '자동이체 설정',
            actionId: 'auto-transfer-setup',
            icon: <CreditCard size={18} />,
            onClick: handleAutoTransferSetup,
        },
        {
            label: '모임 설정/관리',
            actionId: 'manage-group',
            icon: <Settings size={18} />,
            onClick: handleManageGroup,
        },
        {
            label: '모임 탈퇴',
            actionId: 'leave-group',
            icon: <LogOut size={18} />,
            isDanger: true,
            onClick: () => handleNotReady('모임 탈퇴 API는 아직 연결되지 않았습니다.'),
        },
    ];

    const globalItems = [
        {
            label: '알림 설정',
            actionId: 'notification-settings',
            icon: <Bell size={18} />,
            onClick: () => handleNavigate('/profile/push-history'),
        },
        {
            label: 'FAQ / 고객센터',
            actionId: 'faq',
            icon: <HelpCircle size={18} />,
            onClick: () => handleNotReady('고객센터 연결은 아직 준비 중입니다.'),
        },
        {
            label: '로그아웃',
            actionId: 'logout',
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
            data-menu-action={item.actionId}
        >
            <span className="menu-icon">{item.icon}</span>
            <span className="menu-label">{item.label}</span>
            <ChevronRight size={14} className="arrow-icon" />
        </div>
    );

    return (
        <>
        {isInviteModalOpen && (
            <div className="invite-modal-overlay" onClick={() => setIsInviteModalOpen(false)}>
                <div className="invite-modal" onClick={(e) => e.stopPropagation()}>
                    <div className="invite-modal-header">
                        <span className="invite-modal-title">멤버 초대</span>
                        <button className="invite-modal-close" onClick={() => setIsInviteModalOpen(false)}>✕</button>
                    </div>
                    <p className="invite-modal-group-name">{effectiveGroupName || '모임'}</p>
                    <p className="invite-modal-desc">아래 링크를 공유해서 멤버를 초대하세요.</p>
                    <div className="invite-code-box">
                        <span className="invite-code-text">{inviteLink || '초대 링크 없음'}</span>
                        <button
                            className={`invite-copy-btn ${copied ? 'copied' : ''}`}
                            onClick={handleCopyInviteCode}
                            disabled={!inviteLink}
                        >
                            {copied ? '복사됨!' : '복사'}
                        </button>
                    </div>
                </div>
            </div>
        )}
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
                    {hasGroupContext ? (
                        <div className="group-context-section">
                            <div className="menu-header">
                                <Info size={16} className="header-icon" />
                                <span className="group-context-name">{effectiveGroupName || '모임 정보'}</span>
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
        </>
    );
};

export default GroupContextMenu;
