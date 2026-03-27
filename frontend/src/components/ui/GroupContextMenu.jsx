import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    Bell,
    ChevronRight,
    CreditCard,
    HelpCircle,
    Info,
    LogOut,
    Menu,
    Settings,
    Share2,
    Store,
    UserPlus,
} from 'lucide-react';
import { getMeetingDetail } from '../../api/meetings';
import { useAuth } from '../../auth/useAuth';
import { formatMoney } from '../../lib/formatters';
import {
    maskMerchantAccountNo,
    MERCHANT_PAYMENT_CATALOG,
} from '../../lib/merchantPayments';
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

function supportsHoverInteraction() {
    return typeof window !== 'undefined'
        && typeof window.matchMedia === 'function'
        && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function deriveGroupRole(meetingDetail, currentUserId) {
    if (!meetingDetail || currentUserId == null) {
        return null;
    }

    const member = Array.isArray(meetingDetail.members)
        ? meetingDetail.members.find((item) => String(item.userId) === String(currentUserId))
        : null;

    return member?.role ?? null;
}

function resolveImmediateGroupContext(groupId, groupRole, location) {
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
        groupRole:
            typeof groupRole === 'string'
                ? groupRole
                : typeof state.groupRole === 'string'
                    ? state.groupRole
                    : null,
        meetingAccountNo:
            typeof state.meetingAccountNo === 'string'
                ? state.meetingAccountNo
                : typeof state.accountNo === 'string'
                    ? state.accountNo
                    : '',
    };
}

function getStoredGroupId() {
    return (
        normalizeGroupId(window.localStorage.getItem('lastVisitedGroupId'))
        ?? normalizeGroupId(window.localStorage.getItem('lastViewedGroupId'))
    );
}

async function loadMeetingContext(groupId, currentUserId) {
    if (!groupId) {
        return null;
    }

    if (meetingContextCache.has(groupId)) {
        const cached = meetingContextCache.get(groupId);
        return {
            ...cached,
            role: deriveGroupRole(cached, currentUserId),
        };
    }

    if (meetingContextPromiseCache.has(groupId)) {
        const pending = await meetingContextPromiseCache.get(groupId);
        return {
            ...pending,
            role: deriveGroupRole(pending, currentUserId),
        };
    }

    const request = getMeetingDetail(groupId)
        .then((response) => {
            const context = {
                groupId,
                groupName: response?.title || '',
                inviteCode: response?.inviteCode || null,
                accountNo: response?.accountNo || '',
                members: Array.isArray(response?.members) ? response.members : [],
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

    const resolved = await request;
    return {
        ...resolved,
        role: deriveGroupRole(resolved, currentUserId),
    };
}

const GroupContextMenu = ({
    iconColor = '#333',
    iconSize = 20,
    groupId = null,
    groupName = '',
    groupRole = null,
    meetingAccountNo = '',
    extraActions = [],
    inviteCode = null,
    disableAutoGroupContext = true,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const [resolvedGroupContext, setResolvedGroupContext] = useState(null);
    const [isMerchantFlyoutOpen, setIsMerchantFlyoutOpen] = useState(false);
    const [selectedMerchant, setSelectedMerchant] = useState(null);
    const menuRef = useRef(null);
    const navigate = useNavigate();
    const location = useLocation();
    const { logout, user } = useAuth();

    const hoverEnabled = useMemo(() => supportsHoverInteraction(), []);
    const hasExplicitGroupIdProp = groupId !== null;
    const immediateGroupContext = useMemo(
        () => resolveImmediateGroupContext(groupId, groupRole, location),
        [groupId, groupRole, location],
    );
    const hasExplicitMerchantContext = Boolean(
        immediateGroupContext.groupId
        && immediateGroupContext.groupRole
        && (meetingAccountNo || immediateGroupContext.meetingAccountNo),
    );
    const hasExplicitEmptyGroupContext = hasExplicitGroupIdProp && !immediateGroupContext.groupId;
    const candidateGroupId = immediateGroupContext.groupId ?? (
        (disableAutoGroupContext || hasExplicitEmptyGroupContext) ? null : getStoredGroupId()
    );

    useEffect(() => {
        let isMounted = true;

        if (hasExplicitMerchantContext) {
            setResolvedGroupContext(null);
            return undefined;
        }

        if (!candidateGroupId) {
            setResolvedGroupContext(null);
            return undefined;
        }

        loadMeetingContext(candidateGroupId, user?.userId)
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
    }, [candidateGroupId, hasExplicitMerchantContext, user?.userId]);

    useEffect(() => {
        if (!isOpen) {
            setIsMerchantFlyoutOpen(false);
        }
    }, [isOpen]);

    const effectiveGroupId = immediateGroupContext.groupId ?? resolvedGroupContext?.groupId ?? null;
    const effectiveGroupName = groupName.trim()
        || immediateGroupContext.groupName
        || resolvedGroupContext?.groupName
        || '';
    const effectiveInviteCode = inviteCode ?? resolvedGroupContext?.inviteCode ?? null;
    const effectiveMeetingAccountNo = meetingAccountNo
        || immediateGroupContext.meetingAccountNo
        || resolvedGroupContext?.accountNo
        || '';
    const effectiveGroupRole = groupRole
        || immediateGroupContext.groupRole
        || resolvedGroupContext?.role
        || null;
    const hasGroupContext = Boolean(effectiveGroupId);
    const canUseMerchantPayment = hasGroupContext && effectiveGroupRole === 'OWNER';
    const inviteLink = effectiveInviteCode
        ? `${window.location.origin}/join/${effectiveInviteCode}`
        : null;

    const toggleMenu = (event) => {
        event.stopPropagation();
        setIsOpen((prev) => !prev);
    };

    const closeMenu = () => {
        setIsOpen(false);
        setIsMerchantFlyoutOpen(false);
    };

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
            accountNo: meetingAccountNo || cachedContext.accountNo || '',
            members: cachedContext.members ?? [],
        });
    }, [effectiveGroupId, groupName, inviteCode, meetingAccountNo]);

    const handleNavigate = (path, options) => {
        navigate(path, options);
        closeMenu();
    };

    const handleNotReady = (message) => {
        window.alert(message);
        closeMenu();
    };

    const handleCopyInviteCode = () => {
        if (!inviteLink) {
            return;
        }

        navigator.clipboard.writeText(inviteLink).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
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
            handleNotReady('수정할 모임 정보를 찾을 수 없습니다.');
            return;
        }

        if (effectiveGroupRole && effectiveGroupRole !== 'OWNER') {
            handleNotReady('모임 설정은 모임장만 사용할 수 있습니다.');
            return;
        }

        handleNavigate(`/groups/${effectiveGroupId}/edit`);
    };

    const handleMerchantTriggerClick = (event) => {
        event.stopPropagation();

        if (!canUseMerchantPayment) {
            return;
        }

        setIsMerchantFlyoutOpen((prev) => !prev);
    };

    const handleMerchantSelect = (merchant) => {
        setSelectedMerchant(merchant);
        setIsMerchantFlyoutOpen(false);
        setIsOpen(false);
    };

    const handleProductSelect = (product) => {
        if (!effectiveGroupId || !effectiveMeetingAccountNo || !selectedMerchant) {
            handleNotReady('모임 결제 정보를 불러오지 못했습니다.');
            return;
        }

        const merchantPayment = {
            merchantKey: selectedMerchant.merchantKey,
            merchantName: selectedMerchant.merchantName,
            categoryName: selectedMerchant.categoryName,
            depositBankCode: selectedMerchant.bankCode,
            depositAccountNo: selectedMerchant.accountNo,
            productId: product.productId,
            productName: product.productName,
            amount: product.amount,
            bankName: selectedMerchant.bankName,
        };

        setSelectedMerchant(null);

        navigate('/profile/transfer', {
            state: {
                meetingId: effectiveGroupId,
                meetingTitle: effectiveGroupName,
                meetingAccountNo: effectiveMeetingAccountNo,
                returnPath: `${location.pathname}${location.search}`,
                merchantPayment,
            },
        });
    };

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

    return (
        <>
            {isInviteModalOpen && (
                <div className="invite-modal-overlay" onClick={() => setIsInviteModalOpen(false)}>
                    <div className="invite-modal" onClick={(event) => event.stopPropagation()}>
                        <div className="invite-modal-header">
                            <span className="invite-modal-title">멤버 초대</span>
                            <button className="invite-modal-close" onClick={() => setIsInviteModalOpen(false)}>×</button>
                        </div>
                        <p className="invite-modal-group-name">{effectiveGroupName || '모임'}</p>
                        <p className="invite-modal-desc">아래 링크를 공유해서 멤버를 초대해 주세요.</p>
                        <div className="invite-code-box">
                            <span className="invite-code-text">{inviteLink || '초대 링크 없음'}</span>
                            <button
                                className={`invite-copy-btn ${copied ? 'copied' : ''}`}
                                onClick={handleCopyInviteCode}
                                disabled={!inviteLink}
                            >
                                {copied ? '복사됨' : '복사'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {selectedMerchant && (
                <div className="merchant-product-modal-overlay" onClick={() => setSelectedMerchant(null)}>
                    <div className="merchant-product-modal" onClick={(event) => event.stopPropagation()}>
                        <div className="merchant-product-modal-header">
                            <div>
                                <div className="merchant-product-modal-title">{selectedMerchant.merchantName}</div>
                                <div className="merchant-product-modal-subtitle" data-selectable="true">
                                    {selectedMerchant.bankName} {maskMerchantAccountNo(selectedMerchant.accountNo)}
                                </div>
                            </div>
                            <button
                                type="button"
                                className="merchant-product-close"
                                onClick={() => setSelectedMerchant(null)}
                            >
                                ×
                            </button>
                        </div>
                        <div className="merchant-product-list">
                            {selectedMerchant.products.map((product) => (
                                <button
                                    key={product.productId}
                                    type="button"
                                    className="merchant-product-card"
                                    onClick={() => handleProductSelect(product)}
                                >
                                    <div className="merchant-product-name">{product.productName}</div>
                                    <div className="merchant-product-price">{formatMoney(product.amount)}</div>
                                </button>
                            ))}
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
                                    {canUseMerchantPayment && (
                                        <div
                                            className="merchant-flyout-wrap"
                                            onMouseEnter={() => {
                                                if (hoverEnabled) {
                                                    setIsMerchantFlyoutOpen(true);
                                                }
                                            }}
                                            onMouseLeave={() => {
                                                if (hoverEnabled) {
                                                    setIsMerchantFlyoutOpen(false);
                                                }
                                            }}
                                        >
                                            <div
                                                className="menu-item merchant-trigger-item"
                                                onClick={handleMerchantTriggerClick}
                                                data-menu-action="merchant-payment"
                                            >
                                                <span className="menu-icon"><Store size={18} /></span>
                                                <span className="menu-label">상점 결제 (임시)</span>
                                                <ChevronRight size={14} className="arrow-icon" />
                                            </div>

                                            {isMerchantFlyoutOpen && (
                                                <div className="merchant-flyout-menu">
                                                    {MERCHANT_PAYMENT_CATALOG.map((merchant) => (
                                                        <button
                                                            key={merchant.merchantKey}
                                                            type="button"
                                                            className="merchant-flyout-item"
                                                            onClick={() => handleMerchantSelect(merchant)}
                                                        >
                                                            <span>{merchant.menuLabel || merchant.merchantName}</span>
                                                            <ChevronRight size={14} />
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}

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
