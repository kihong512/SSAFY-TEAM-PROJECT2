import React, { useEffect, useState } from 'react';
import { Bell, ChevronRight, LogOut, RefreshCw, Send, Shield, UserX } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import Avatar from '../components/ui/Avatar';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { getMyAccounts } from '../api/accounts';
import { useAuth } from '../auth/useAuth';
import { formatMoney } from '../lib/formatters';

const emptyAccounts = [];

const ProfilePage = () => {
    const navigate = useNavigate();
    const { logout, user } = useAuth();
    const [accounts, setAccounts] = useState(emptyAccounts);
    const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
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

    const primaryAccount = accounts[0] ?? null;

    const handleLogout = async () => {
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

    return (
        <PageShell title="프로필">
            <div className="integration-stack">
                {errorMessage && <div className="integration-error">{errorMessage}</div>}

                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div className="integration-avatar-row">
                            <Avatar
                                name={user?.name}
                                src={user?.profileImg}
                                size="lg"
                            />
                            <div className="integration-avatar-row__content">
                                <strong className="integration-section-title">{user?.name || '사용자 정보 없음'}</strong>
                                <span className="integration-muted">{user?.email || '이메일 정보 없음'}</span>
                                <div className="integration-inline">
                                    <span className="integration-chip">{user?.provider || 'provider 미확인'}</span>
                                    <span className={user?.mfaEnabled ? 'integration-chip' : 'integration-chip integration-chip--muted'}>
                                        {user?.mfaEnabled ? 'MFA 활성화' : 'MFA 비활성화'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </Card>

                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div>
                            <h2 className="integration-card__title">대표 계좌</h2>
                            <p className="integration-card__description">
                                `/api/v1/accounts/me`의 첫 번째 계좌를 기본 계좌로 사용합니다.
                            </p>
                        </div>
                    </div>

                    {isLoadingAccounts && <div className="integration-note">계좌 정보를 불러오는 중입니다.</div>}

                    {!isLoadingAccounts && !primaryAccount && (
                        <div className="integration-note">
                            연결된 계좌가 없습니다. 이번 브랜치에서는 빈 상태를 그대로 노출하고 이체 관련 액션을 비활성화합니다.
                        </div>
                    )}

                    {!isLoadingAccounts && primaryAccount && (
                        <>
                            <div className="integration-stats">
                                <div className="integration-stat">
                                    <span className="integration-stat__label">은행</span>
                                    <strong className="integration-stat__value">{primaryAccount.bankName}</strong>
                                </div>
                                <div className="integration-stat">
                                    <span className="integration-stat__label">계좌번호</span>
                                    <strong className="integration-stat__value">{primaryAccount.accountNo}</strong>
                                </div>
                                <div className="integration-stat">
                                    <span className="integration-stat__label">잔액</span>
                                    <strong className="integration-stat__value">
                                        {formatMoney(primaryAccount.accountBalance)}
                                    </strong>
                                </div>
                            </div>

                            <div className="integration-actions">
                                <Button type="button" onClick={() => navigate('/profile/history')}>
                                    거래 내역
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => navigate('/profile/transfer')}
                                >
                                    <Send size={16} />
                                    송금하기
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => navigate('/profile/auto-transfer')}
                                >
                                    <RefreshCw size={16} />
                                    자동이체 관리
                                </Button>
                            </div>
                        </>
                    )}
                </Card>

                <div className="integration-grid integration-grid--2">
                    <Card className="integration-card">
                        <h3 className="integration-card__title">설정</h3>
                        <div className="integration-link-list">
                            <button
                                className="integration-link-card"
                                type="button"
                                onClick={() => navigate('/profile/push-history')}
                            >
                                <div className="integration-inline">
                                    <Bell size={18} />
                                    <span>푸시 알림과 알림 기록</span>
                                </div>
                                <ChevronRight size={16} />
                            </button>

                            <button
                                className="integration-link-card"
                                type="button"
                                onClick={() => navigate('/profile/security')}
                            >
                                <div className="integration-inline">
                                    <Shield size={18} />
                                    <span>보안 설정과 MFA 관리</span>
                                </div>
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </Card>

                    <Card className="integration-card">
                        <h3 className="integration-card__title">기타</h3>
                        <div className="integration-link-list">
                            <button className="integration-link-card" type="button" onClick={handleLogout}>
                                <div className="integration-inline">
                                    <LogOut size={18} />
                                    <span>{isLoggingOut ? '로그아웃 중...' : '로그아웃'}</span>
                                </div>
                                <ChevronRight size={16} />
                            </button>

                            <div className="integration-link-card">
                                <div className="integration-inline">
                                    <UserX size={18} />
                                    <span>회원 탈퇴</span>
                                </div>
                                <span className="integration-chip integration-chip--muted">목업 유지</span>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
        </PageShell>
    );
};

export default ProfilePage;
