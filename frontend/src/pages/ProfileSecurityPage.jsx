import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, KeyRound, RefreshCw, ShieldCheck, ShieldOff, Smartphone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { useAuth } from '../auth/useAuth';
import './ProfileSecurityPage.css';

const ProfileSecurityPage = () => {
    const navigate = useNavigate();
    const {
        devBypassEnabled,
        disableMfa,
        enableMfa,
        getMfaStatus,
        regenerateBackupCodes,
        startMfaSetup,
        user,
    } = useAuth();
    const hasLoadedRef = useRef(false);
    const [isStatusLoading, setIsStatusLoading] = useState(true);
    const [isWorking, setIsWorking] = useState('');
    const [mfaStatus, setMfaStatus] = useState({
        enabled: false,
        backupCodesRemaining: 0,
        trustedDeviceSupported: true,
    });
    const [setupData, setSetupData] = useState(null);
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
                message: error.message || '보안 설정 상태를 불러오지 못했습니다.',
            });
        } finally {
            setIsStatusLoading(false);
        }
    }

    useEffect(() => {
        if (hasLoadedRef.current) {
            return;
        }

        hasLoadedRef.current = true;
        let isMounted = true;

        async function loadInitialStatus() {
            setIsStatusLoading(true);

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
                    message: error.message || '보안 설정 상태를 불러오지 못했습니다.',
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

        try {
            const nextSetup = await startMfaSetup();
            setSetupData(nextSetup);
            setRecoveryCodes([]);
        } catch (error) {
            setFeedback({
                type: 'error',
                message: error.message || 'OTP 설정 정보를 준비하지 못했습니다.',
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
            setRecoveryCodes(result.recoveryCodes);
            setActivationCode('');
            setSetupData(null);
            await loadStatus();
            setFeedback({
                type: 'success',
                message: '2차 인증이 활성화되었습니다. 아래 백업코드를 안전한 곳에 저장하세요.',
            });
        } catch (error) {
            setFeedback({
                type: 'error',
                message: error.message || '2차 인증 활성화에 실패했습니다.',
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
            setRecoveryCodes(result.recoveryCodes);
            setRegenerateCode('');
            await loadStatus();
            setFeedback({
                type: 'success',
                message: '백업코드를 새로 발급했습니다. 이전 코드는 모두 폐기됩니다.',
            });
        } catch (error) {
            setFeedback({
                type: 'error',
                message: error.message || '백업코드 재발급에 실패했습니다.',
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
            await loadStatus();
            setFeedback({
                type: 'success',
                message: '2차 인증이 해제되었습니다.',
            });
        } catch (error) {
            setFeedback({
                type: 'error',
                message: error.message || '2차 인증 해제에 실패했습니다.',
            });
        } finally {
            setIsWorking('');
        }
    }

    const qrImageUrl = setupData
        ? `https://quickchart.io/qr?size=240&text=${encodeURIComponent(setupData.otpauthUrl)}`
        : '';

    return (
        <div className="security-page">
            <header className="page-header">
                <button className="back-btn" onClick={() => navigate('/profile')} aria-label="프로필로 돌아가기">
                    <ArrowLeft size={22} />
                </button>
                <h1 className="page-title">보안 설정</h1>
                <div style={{ width: 32 }} aria-hidden="true"></div>
            </header>

            <Card className="security-hero" padding="lg">
                <div className="security-hero-header">
                    <div>
                        <span className={`security-state-pill ${mfaStatus.enabled ? 'enabled' : 'disabled'}`}>
                            {mfaStatus.enabled ? '2차 인증 활성화됨' : '2차 인증 비활성화'}
                        </span>
                        <h2>Google OTP로 계정을 한 번 더 보호하세요</h2>
                        <p>
                            로그인 후 Google Authenticator 앱의 인증번호를 한 번 더 확인합니다.
                            신뢰 기기를 저장하면 같은 브라우저에서 30일 동안 재인증을 생략할 수 있습니다.
                        </p>
                    </div>
                    <div className="security-device-card">
                        <ShieldCheck size={22} />
                        <span>{user?.email ?? '로그인된 계정'}</span>
                    </div>
                </div>

                <div className="security-highlight-list">
                    <div className="security-highlight-item">
                        <Smartphone size={18} />
                        Google Authenticator 호환 OTP
                    </div>
                    <div className="security-highlight-item">
                        <KeyRound size={18} />
                        백업코드 {mfaStatus.backupCodesRemaining}개 남음
                    </div>
                    <div className="security-highlight-item">
                        <ShieldCheck size={18} />
                        신뢰 기기 30일 유지
                    </div>
                </div>
            </Card>

            {feedback.message && (
                <div className={`security-feedback ${feedback.type === 'error' ? 'error' : 'success'}`}>
                    {feedback.message}
                </div>
            )}

            {devBypassEnabled && (
                <div className="security-feedback info">
                    개발 모드에서는 OTP 인증번호로 <strong>123456</strong> 을 사용합니다.
                </div>
            )}

            <div className="security-grid">
                <Card className="security-section-card" noShadow padding="lg">
                    <div className="security-section-heading">
                        <div>
                            <h3>현재 상태</h3>
                            <p>백업코드 수와 보안 옵션 상태를 확인할 수 있습니다.</p>
                        </div>
                    </div>

                    {isStatusLoading ? (
                        <p className="security-muted">보안 설정을 불러오는 중입니다...</p>
                    ) : (
                        <div className="security-status-grid">
                            <div className="security-status-box">
                                <span>2차 인증</span>
                                <strong>{mfaStatus.enabled ? '활성화' : '비활성화'}</strong>
                            </div>
                            <div className="security-status-box">
                                <span>남은 백업코드</span>
                                <strong>{mfaStatus.backupCodesRemaining}개</strong>
                            </div>
                            <div className="security-status-box">
                                <span>신뢰 기기</span>
                                <strong>{mfaStatus.trustedDeviceSupported ? '지원' : '미지원'}</strong>
                            </div>
                        </div>
                    )}
                </Card>

                {!mfaStatus.enabled && (
                    <Card className="security-section-card" noShadow padding="lg">
                        <div className="security-section-heading">
                            <div>
                                <h3>Google OTP 등록</h3>
                                <p>QR 코드를 스캔하거나 수동 키를 앱에 입력한 뒤, OTP 코드를 검증하세요.</p>
                            </div>
                            <Button onClick={handleStartSetup} disabled={isWorking === 'setup'}>
                                {isWorking === 'setup' ? '준비 중...' : '설정 시작'}
                            </Button>
                        </div>

                        {!setupData ? (
                            <p className="security-muted">
                                아직 OTP 설정을 시작하지 않았습니다. 설정 시작 버튼을 눌러 QR 코드를 생성하세요.
                            </p>
                        ) : (
                            <div className="security-setup-layout">
                                <div className="security-qr-wrapper">
                                    <img className="security-qr-image" src={qrImageUrl} alt="Google OTP QR code" />
                                </div>

                                <div className="security-setup-details">
                                    <div>
                                        <span className="security-label">수동 입력 키</span>
                                        <div className="security-manual-key">{setupData.manualKey}</div>
                                    </div>

                                    <form className="security-inline-form" onSubmit={handleEnableMfa}>
                                        <label className="security-label" htmlFor="enable-otp-code">
                                            앱에 표시된 6자리 OTP 코드
                                        </label>
                                        <input
                                            id="enable-otp-code"
                                            className="security-code-input"
                                            value={activationCode}
                                            onChange={(event) =>
                                                setActivationCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                                            }
                                            inputMode="numeric"
                                            placeholder="123456"
                                        />
                                        <Button
                                            type="submit"
                                            disabled={isWorking === 'enable' || activationCode.length !== 6}
                                        >
                                            {isWorking === 'enable' ? '활성화 중...' : 'OTP 활성화'}
                                        </Button>
                                    </form>
                                </div>
                            </div>
                        )}
                    </Card>
                )}

                {mfaStatus.enabled && (
                    <>
                        <Card className="security-section-card" noShadow padding="lg">
                            <div className="security-section-heading">
                                <div>
                                    <h3>백업코드 재발급</h3>
                                    <p>현재 OTP 코드로 재확인 후 새로운 백업코드를 발급합니다.</p>
                                </div>
                                <RefreshCw size={18} className="security-heading-icon" />
                            </div>

                            <form className="security-inline-form" onSubmit={handleRegenerateCodes}>
                                <label className="security-label" htmlFor="regenerate-otp-code">
                                    재발급 확인용 OTP 코드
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
                                    {isWorking === 'regenerate' ? '재발급 중...' : '백업코드 재발급'}
                                </Button>
                            </form>
                        </Card>

                        <Card className="security-section-card" noShadow padding="lg">
                            <div className="security-section-heading">
                                <div>
                                    <h3>2차 인증 해제</h3>
                                    <p>해제하면 다음 로그인부터 OTP 확인 없이 계정에 진입할 수 있습니다.</p>
                                </div>
                                <ShieldOff size={18} className="security-heading-icon danger" />
                            </div>

                            <form className="security-inline-form" onSubmit={handleDisableMfa}>
                                <label className="security-label" htmlFor="disable-otp-code">
                                    해제 확인용 OTP 코드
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
                                    {isWorking === 'disable' ? '해제 중...' : '2차 인증 해제'}
                                </Button>
                            </form>
                        </Card>
                    </>
                )}

                {recoveryCodes.length > 0 && (
                    <Card className="security-section-card" noShadow padding="lg">
                        <div className="security-section-heading">
                            <div>
                                <h3>백업코드</h3>
                                <p>각 코드는 한 번만 사용할 수 있습니다. 안전한 곳에 따로 보관하세요.</p>
                            </div>
                        </div>

                        <div className="security-code-grid">
                            {recoveryCodes.map((recoveryCode) => (
                                <div key={recoveryCode} className="security-code-card">
                                    {recoveryCode}
                                </div>
                            ))}
                        </div>
                    </Card>
                )}
            </div>
        </div>
    );
};

export default ProfileSecurityPage;
