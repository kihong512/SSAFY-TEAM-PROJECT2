import React, { useEffect, useState } from 'react';
import { ChevronLeft, KeyRound, RefreshCw, ShieldCheck, ShieldOff, Smartphone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import { useAuth } from '../auth/useAuth';
import MfaRecoveryCodesPanel from './MfaRecoveryCodesPanel';
import MfaSetupPanel from './MfaSetupPanel';
import './ProfileSecurityPage.css';

const initialMfaStatus = {
    enabled: false,
    enrollmentStatus: 'DEFERRED',
    backupCodesRemaining: 0,
    trustedDeviceSupported: true,
};

const enrollmentCopyMap = {
    PENDING: '등록 권장',
    DEFERRED: '등록 보류',
    ENABLED: 'MFA 활성화',
};

const ProfileSecurityPage = () => {
    const navigate = useNavigate();
    const {
        devBypassEnabled,
        disableMfa,
        enableMfa,
        getMfaStatus,
        refreshAuthState,
        regenerateBackupCodes,
        startMfaSetup,
        user,
    } = useAuth();
    const [isStatusLoading, setIsStatusLoading] = useState(true);
    const [isWorking, setIsWorking] = useState('');
    const [mfaStatus, setMfaStatus] = useState(initialMfaStatus);
    const [setupStatus, setSetupStatus] = useState('idle');
    const [setupData, setSetupData] = useState(null);
    const [setupErrorMessage, setSetupErrorMessage] = useState('');
    const [activationCode, setActivationCode] = useState('');
    const [disableCode, setDisableCode] = useState('');
    const [regenerateCode, setRegenerateCode] = useState('');
    const [recoveryCodes, setRecoveryCodes] = useState([]);
    const [feedback, setFeedback] = useState({ type: '', message: '' });

    async function loadStatus({ withSkeleton = false } = {}) {
        if (withSkeleton) {
            setIsStatusLoading(true);
        }

        try {
            const nextStatus = await getMfaStatus();
            setMfaStatus(nextStatus);
        } catch (error) {
            setFeedback({
                type: 'error',
                message: error.message || 'MFA 상태를 불러오지 못했습니다.',
            });
        } finally {
            setIsStatusLoading(false);
        }
    }

    useEffect(() => {
        let isMounted = true;
        setIsStatusLoading(true);

        async function loadInitialStatus() {
            try {
                const nextStatus = await getMfaStatus();

                if (!isMounted) {
                    return;
                }

                setMfaStatus(nextStatus);
            } catch (error) {
                if (!isMounted) {
                    return;
                }

                setFeedback({
                    type: 'error',
                    message: error.message || 'MFA 상태를 불러오지 못했습니다.',
                });
            } finally {
                if (isMounted) {
                    setIsStatusLoading(false);
                }
            }
        }

        loadInitialStatus();

        return () => {
            isMounted = false;
        };
    }, [getMfaStatus]);

    async function handleStartSetup() {
        setIsWorking('setup');
        setFeedback({ type: '', message: '' });
        setSetupErrorMessage('');
        setSetupStatus('loading');
        setSetupData(null);

        try {
            const nextSetup = await startMfaSetup();
            setSetupData(nextSetup);
            setRecoveryCodes([]);
            setSetupStatus('ready');
        } catch (error) {
            setSetupStatus('error');
            setSetupErrorMessage(error.message || 'OTP 등록 정보를 준비하지 못했습니다.');
            setFeedback({
                type: 'error',
                message: error.message || 'OTP 등록 정보를 준비하지 못했습니다.',
            });
        } finally {
            setIsWorking('');
        }
    }

    async function handleEnableMfa(event) {
        event.preventDefault();
        setIsWorking('enable');
        setFeedback({ type: '', message: '' });

        try {
            const result = await enableMfa({ code: activationCode });
            setRecoveryCodes(result?.recoveryCodes ?? []);
            setActivationCode('');
            setSetupData(null);
            setSetupErrorMessage('');
            setSetupStatus('idle');
            await Promise.all([
                loadStatus(),
                refreshAuthState({ showLoading: false }),
            ]);
            setFeedback({
                type: 'success',
                message: 'MFA가 활성화되었습니다. 아래 백업 코드를 안전한 곳에 저장해 주세요.',
            });
        } catch (error) {
            setFeedback({
                type: 'error',
                message: error.message || 'MFA를 활성화하지 못했습니다.',
            });
        } finally {
            setIsWorking('');
        }
    }

    async function handleRegenerateCodes(event) {
        event.preventDefault();
        setIsWorking('regenerate');
        setFeedback({ type: '', message: '' });

        try {
            const result = await regenerateBackupCodes({ code: regenerateCode });
            setRecoveryCodes(result?.recoveryCodes ?? []);
            setRegenerateCode('');
            await loadStatus();
            setFeedback({
                type: 'success',
                message: '새 백업 코드가 발급되었습니다. 기존 코드는 더 이상 사용할 수 없습니다.',
            });
        } catch (error) {
            setFeedback({
                type: 'error',
                message: error.message || '백업 코드를 재발급하지 못했습니다.',
            });
        } finally {
            setIsWorking('');
        }
    }

    async function handleDisableMfa(event) {
        event.preventDefault();
        setIsWorking('disable');
        setFeedback({ type: '', message: '' });

        try {
            await disableMfa({ code: disableCode });
            setDisableCode('');
            setRecoveryCodes([]);
            setSetupData(null);
            setSetupErrorMessage('');
            setSetupStatus('idle');
            setActivationCode('');
            await Promise.all([
                loadStatus(),
                refreshAuthState({ showLoading: false }),
            ]);
            setFeedback({
                type: 'success',
                message: '이 계정의 MFA가 비활성화되었습니다.',
            });
        } catch (error) {
            setFeedback({
                type: 'error',
                message: error.message || 'MFA를 비활성화하지 못했습니다.',
            });
        } finally {
            setIsWorking('');
        }
    }

    const statePillLabel = mfaStatus.enabled
        ? enrollmentCopyMap.ENABLED
        : enrollmentCopyMap[mfaStatus.enrollmentStatus] ?? '등록 가능';

    const shouldShowStatusCard = false;

    return (
        <div className="security-page-container">
            <header className="detail-header">
                <div className="at-header-back" onClick={() => navigate('/profile')}>
                    <ChevronLeft size={20} />
                    <span>뒤로</span>
                </div>
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu />
                </div>
            </header>

            <div className="security-content">
                <h2 className="content-title">보안 설정</h2>


            <Card className="security-hero" padding="lg">
                <div className="security-hero-header">
                    <div>
                        <span className={`security-state-pill ${mfaStatus.enabled ? 'enabled' : 'disabled'}`}>
                            {statePillLabel}
                        </span>
                        <h2>Google Authenticator로 계정을 보호하세요</h2>
                        <p>
                            로그인 시 한 번 더 확인하고, 필요할 때 백업 코드를 다시 발급받고,
                            신뢰 기기를 등록해 더 편하게 로그인할 수 있습니다.
                        </p>
                    </div>
                    <div className="security-device-card">
                        <ShieldCheck size={22} />
                        <span>{user?.email ?? '현재 로그인한 계정'}</span>
                    </div>
                </div>

                <div className="security-highlight-list">
                    <div className="security-highlight-item">
                        <Smartphone size={18} />
                        Google Authenticator OTP
                    </div>
                    <div className="security-highlight-item">
                        <KeyRound size={18} />
                        남은 백업 코드: {mfaStatus.backupCodesRemaining}
                    </div>
                    <div className="security-highlight-item">
                        <ShieldCheck size={18} />
                        신뢰 기기 지원: {mfaStatus.trustedDeviceSupported ? '사용' : '미사용'}
                    </div>
                </div>
            </Card>

            {feedback.message ? (
                <div className={`security-feedback ${feedback.type === 'error' ? 'error' : 'success'}`}>
                    {feedback.message}
                </div>
            ) : null}

            {devBypassEnabled ? (
                <div className="security-feedback info">
                    개발 모드 OTP 코드: <strong>123456</strong>
                </div>
            ) : null}

            <div className="security-grid">
                {shouldShowStatusCard ? (
                <Card className="security-section-card" noShadow padding="lg">
                    <div className="security-section-heading">
                        <div>
                            <h3>현재 상태</h3>
                            <p>MFA 상태와 남은 백업 코드 수, 신뢰 기기 지원 여부를 확인할 수 있습니다.</p>
                        </div>
                    </div>

                    {isStatusLoading ? (
                        <p className="security-muted">보안 설정을 불러오고 있어요...</p>
                    ) : (
                        <div className="security-status-grid">
                            <div className="security-status-box">
                                <span>MFA</span>
                                <strong>{mfaStatus.enabled ? '활성화' : '비활성화'}</strong>
                            </div>
                            <div className="security-status-box">
                                <span>등록 상태</span>
                                <strong>{mfaStatus.enrollmentStatus}</strong>
                            </div>
                            <div className="security-status-box">
                                <span>신뢰 기기</span>
                                <strong>{mfaStatus.trustedDeviceSupported ? '지원됨' : '미지원'}</strong>
                            </div>
                        </div>
                    )}
                </Card>
                ) : null}

                {!isStatusLoading && !mfaStatus.enabled ? (
                    <MfaSetupPanel
                        title="Google Authenticator 등록"
                        description="QR 코드를 생성하고 앱을 연결한 뒤 인증번호 1개를 입력하면 MFA가 활성화됩니다."
                        setupState={setupStatus}
                        setupData={setupData}
                        errorMessage={setupErrorMessage}
                        activationCode={activationCode}
                        onActivationCodeChange={setActivationCode}
                        onStartSetup={handleStartSetup}
                        onSubmit={handleEnableMfa}
                        isSubmitting={isWorking === 'enable'}
                        startButtonLabel="등록 시작"
                        submitButtonLabel="MFA 활성화"
                        emptyStateMessage="등록을 시작하면 QR 코드와 수동 입력 키가 생성됩니다."
                    />
                ) : null}

                {!isStatusLoading && mfaStatus.enabled ? (
                    <>
                        <Card className="security-section-card" noShadow padding="lg">
                            <div className="security-section-heading">
                                <div>
                                    <h3>백업 코드 재발급</h3>
                                    <p>현재 인증번호를 입력하면 새 백업 코드 묶음을 발급받을 수 있습니다.</p>
                                </div>
                                <RefreshCw size={18} className="security-heading-icon" />
                            </div>

                            <form className="security-inline-form" onSubmit={handleRegenerateCodes}>
                                <label className="security-label" htmlFor="regenerate-otp-code">
                                    현재 인증번호
                                </label>
                                <input
                                    id="regenerate-otp-code"
                                    className="security-code-input"
                                    value={regenerateCode}
                                    onChange={(event) =>
                                        setRegenerateCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                                    }
                                    inputMode="numeric"
                                    placeholder="123456"
                                />
                                <Button
                                    type="submit"
                                    disabled={isWorking === 'regenerate' || regenerateCode.length !== 6}
                                >
                                    {isWorking === 'regenerate' ? '재발급 중...' : '백업 코드 재발급'}
                                </Button>
                            </form>
                        </Card>

                        <Card className="security-section-card" noShadow padding="lg">
                            <div className="security-section-heading">
                                <div>
                                    <h3>MFA 비활성화</h3>
                                    <p>현재 인증번호를 입력하면 로그인 시 2차 인증 단계를 해제할 수 있습니다.</p>
                                </div>
                                <ShieldOff size={18} className="security-heading-icon danger" />
                            </div>

                            <form className="security-inline-form" onSubmit={handleDisableMfa}>
                                <label className="security-label" htmlFor="disable-otp-code">
                                    현재 인증번호
                                </label>
                                <input
                                    id="disable-otp-code"
                                    className="security-code-input"
                                    value={disableCode}
                                    onChange={(event) =>
                                        setDisableCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                                    }
                                    inputMode="numeric"
                                    placeholder="123456"
                                />
                                <Button
                                    type="submit"
                                    variant="outline"
                                    disabled={isWorking === 'disable' || disableCode.length !== 6}
                                >
                                    {isWorking === 'disable' ? '해제 중...' : 'MFA 비활성화'}
                                </Button>
                            </form>
                        </Card>
                    </>
                ) : null}

                {!isStatusLoading ? <MfaRecoveryCodesPanel recoveryCodes={recoveryCodes} /> : null}
            </div>
        </div>
    </div>
);
};

export default ProfileSecurityPage;
