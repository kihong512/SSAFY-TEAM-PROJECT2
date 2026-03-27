import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Shield, LogOut, RefreshCw, ChevronRight, Send, UserX } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import Avatar from '../components/ui/Avatar';
import Card from '../components/ui/Card';
import { getMyAccounts } from '../api/accounts';
import { useAuth } from '../auth/useAuth';
import { formatMoney } from '../lib/formatters';
import cardImg from '../assets/char-card.png';
import './ProfilePage.css';

const emptyAccounts = [];

const ProfilePage = () => {
    const navigate = useNavigate();
    const { logout, withdrawUser, user } = useAuth();
    const [accounts, setAccounts] = useState(emptyAccounts);
    const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [isWithdrawing, setIsWithdrawing] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        let isMounted = true;

        async function loadAccounts() {
            setIsLoadingAccounts(true);
            setErrorMessage('');

            try {
                const response = await getMyAccounts();
                if (isMounted) {
                    setAccounts(Array.isArray(response) ? response : emptyAccounts);
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '계좌 정보를 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoadingAccounts(false);
                }
            }
        }

        loadAccounts();

        return () => {
            isMounted = false;
        };
    }, []);

    const primaryAccount = accounts.find((a) => a.accountType === 'PERSONAL') ?? accounts[0] ?? null;

    const handleLogout = async () => {
        if (!window.confirm('로그아웃을 하시겠습니까?')) {
            return;
        }

        setIsLoggingOut(true);
        setErrorMessage('');

        try {
            await logout();
            navigate('/login', { replace: true });
        } catch (error) {
            setErrorMessage(error.message || '로그아웃하지 못했습니다.');
        } finally {
            setIsLoggingOut(false);
        }
    };

    const handleWithdraw = async () => {
        if (!window.confirm('정말 탈퇴하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
            return;
        }

        setIsWithdrawing(true);
        setErrorMessage('');

        try {
            await withdrawUser();
            navigate('/login', { replace: true });
        } catch (error) {
            setErrorMessage(error.message || '회원 탈퇴에 실패했습니다.');
        } finally {
            setIsWithdrawing(false);
        }
    };

    return (
        <div className="profile-page">
            <header className="detail-header">
                <div style={{ flex: 1 }}></div>
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu />
                </div>
            </header>

            <div className="profile-content">
                <h2 className="content-title">프로필</h2>
                {errorMessage && <p className="profile-error-message">{errorMessage}</p>}

                <div className="settings-list">
                    <Card className="settings-card" noShadow padding="none">
                        <div className="settings-group-title">내 정보</div>
                        <div className="profile-info-row-card">
                            <Avatar name={user?.name} src={user?.profileImg} size="lg" />
                            <div className="profile-text">
                                <h2>{user?.name || '사용자'}</h2>
                                <p>{user?.email || '이메일 정보가 없습니다.'}</p>
                            </div>
                        </div>
                    </Card>

                    <Card className="settings-card" noShadow padding="none">
                        <div className="settings-group-title">금융 및 계좌</div>

                        {isLoadingAccounts && (
                            <div className="account-empty-state">
                                계좌 정보를 불러오는 중입니다.
                            </div>
                        )}

                        {!isLoadingAccounts && !primaryAccount && (
                            <div className="account-empty-state">
                                연결된 계좌가 없습니다. 이체와 자동이체는 계좌 연결 후 사용할 수 있습니다.
                            </div>
                        )}

                        {!isLoadingAccounts && primaryAccount && (
                            <>
                                <div className="account-card-container">
                                    <div
                                        className="account-card-wrapper"
                                        onClick={() => navigate('/profile/history')}
                                    >
                                        <img src={cardImg} alt="" className="account-card-deco" />
                                        <div className="account-card-top-row">
                                            <div className="account-card-name-group">
                                                <div className="account-bank-name">{primaryAccount.bankName}</div>
                                                <div className="account-card-label">{primaryAccount.accountName || '내 계좌'}</div>
                                            </div>
                                            <div className="account-card-actions">
                                                <button
                                                    className="auto-transfer-btn"
                                                    type="button"
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        navigate('/profile/auto-transfer');
                                                    }}
                                                >
                                                    <RefreshCw size={11} />
                                                    자동이체 관리
                                                </button>
                                                <button
                                                    className="transfer-action-btn"
                                                    type="button"
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        navigate('/profile/transfer');
                                                    }}
                                                >
                                                    <Send size={11} />
                                                    이체하기
                                                </button>
                                            </div>
                                        </div>
                                        <div className="account-card-chip">
                                            <div className="chip-inner">
                                                <div className="chip-line h" />
                                                <div className="chip-line v" />
                                            </div>
                                        </div>
                                        <div className="account-card-number-row" data-selectable="true">
                                            {(primaryAccount.accountNo || '').replace(/-/g, ' ')}
                                        </div>
                                        <div className="account-card-bottom-row">
                                            <div className="account-card-bottom-left">
                                                <div className="account-balance-label">잔액</div>
                                                <div className="account-balance">{formatMoney(primaryAccount.accountBalance)}</div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="account-card-hint">
                                        <ChevronRight size={14} />
                                        카드를 누르면 이체 내역을 볼 수 있어요
                                    </div>
                                </div>
                            </>
                        )}
                    </Card>

                    <Card className="settings-card" noShadow padding="none">
                        <div className="settings-group-title">앱 설정</div>
                        <div className="settings-item" onClick={() => navigate('/profile/push-history')}>
                            <div className="item-icon-wrapper"><Bell size={20} /></div>
                            <div className="item-content">
                                <h4>푸시 알림 설정</h4>
                                <p>알림 수신 설정 및 내역 조회</p>
                            </div>
                            <ChevronRight className="item-arrow" size={20} />
                        </div>
                        <div className="settings-item border-none" onClick={() => navigate('/profile/security')}>
                            <div className="item-icon-wrapper"><Shield size={20} /></div>
                            <div className="item-content">
                                <h4>보안 설정</h4>
                                <p>결제 및 주요 설정 수정 시 사용</p>
                            </div>
                            <ChevronRight className="item-arrow" size={20} />
                        </div>
                    </Card>

                    <Card className="settings-card" noShadow padding="none">
                        <div className="settings-group-title">기타</div>
                        <div className="settings-item" onClick={handleLogout}>
                            <div className="item-icon-wrapper text-danger"><LogOut size={20} /></div>
                            <div className="item-content">
                                <h4>{isLoggingOut ? '로그아웃 중...' : '로그아웃'}</h4>
                            </div>
                        </div>
                        <div className="settings-item border-none" onClick={!isWithdrawing ? handleWithdraw : undefined}>
                            <div className="item-icon-wrapper text-danger"><UserX size={20} /></div>
                            <div className="item-content">
                                <h4>{isWithdrawing ? '탈퇴 처리 중...' : '회원 탈퇴'}</h4>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;
