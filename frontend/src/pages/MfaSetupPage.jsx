import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { mockAuthFixtures } from '../auth/authApi';
import '../auth/auth-ui.css';
import Button from '../components/ui/Button';
import { useAuth } from '../auth/useAuth';
import MfaRecoveryCodesPanel from './MfaRecoveryCodesPanel';
import MfaSetupPanel from './MfaSetupPanel';
import './MfaFlowPage.css';
import './ProfileSecurityPage.css';

const MfaSetupPage = () => {
    const navigate = useNavigate();
    const {
        devBypassEnabled,
        deferMfaEnrollment,
        enableMfa,
        refreshAuthState,
        startMfaSetup,
        user,
    } = useAuth();
    const [setupStatus, setSetupStatus] = useState('idle');
    const [setupData, setSetupData] = useState(null);
    const [setupErrorMessage, setSetupErrorMessage] = useState('');
    const [activationCode, setActivationCode] = useState('');
    const [recoveryCodes, setRecoveryCodes] = useState([]);
    const [feedback, setFeedback] = useState({ type: '', message: '' });
    const [isWorking, setIsWorking] = useState('');

    async function handleStartSetup() {
        setIsWorking('setup');
        setFeedback({ type: '', message: '' });
        setSetupErrorMessage('');
        setSetupStatus('loading');
        setSetupData(null);

        try {
            const nextSetup = await startMfaSetup();
            setSetupData(nextSetup);
            setSetupStatus('ready');
        } catch (error) {
            const message = error.message || 'OTP 등록 정보를 불러오지 못했습니다. 다시 시도해 주세요.';
            setSetupStatus('error');
            setSetupErrorMessage(message);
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
            setSetupData(null);
            setSetupErrorMessage('');
            setSetupStatus('idle');
            setActivationCode('');
            setFeedback({
                type: 'success',
                message: '2차 인증이 등록되었습니다. 아래 백업 코드를 안전한 곳에 저장해 주세요.',
            });
        } catch (error) {
            setFeedback({
                type: 'error',
                message: error.message || '2차 인증 등록에 실패했습니다. 다시 시도해 주세요.',
            });
        } finally {
            setIsWorking('');
        }
    }

    async function handleContinue() {
        setIsWorking('continue');
        setFeedback({ type: '', message: '' });

        try {
            await refreshAuthState({ showLoading: false });
            navigate('/groups', { replace: true });
        } catch (error) {
            setFeedback({
                type: 'error',
                message: error.message || '로그인 상태 갱신에 실패했습니다. 다시 시도해 주세요.',
            });
        } finally {
            setIsWorking('');
        }
    }

    async function handleDefer() {
        setIsWorking('defer');
        setFeedback({ type: '', message: '' });

        try {
            await deferMfaEnrollment();
            navigate('/groups', { replace: true });
        } catch (error) {
            setFeedback({
                type: 'error',
                message: error.message || '선택을 저장하지 못했습니다. 다시 시도해 주세요.',
            });
        } finally {
            setIsWorking('');
        }
    }

    return (
        <div className="mfa-flow-shell">
            <div className="mfa-flow-container">
                <div className="auth-panel mfa-flow-panel">
                    <span className="auth-kicker">
                        <ShieldCheck size={16} />
                        OTP 등록
                    </span>
                    <h1 className="auth-title">Google Authenticator를 등록해 주세요</h1>
                    <p className="auth-description">
                        {user?.email || '이 계정'}을 더 안전하게 보호할 수 있도록 QR 코드를 생성한 뒤
                        앱에서 표시되는 6자리 인증번호를 입력해 주세요.
                    </p>

                    {feedback.message ? (
                        <div className={`security-feedback ${feedback.type === 'error' ? 'error' : 'success'}`}>
                            {feedback.message}
                        </div>
                    ) : null}

                    {devBypassEnabled ? (
                        <div className="auth-dev-banner">
                            개발 모드 OTP: <strong>{mockAuthFixtures.otpCode}</strong>
                        </div>
                    ) : null}

                    <div className="mfa-flow-stack">
                        {!recoveryCodes.length ? (
                            <MfaSetupPanel
                                title="인증 앱 연결"
                                description="QR 코드를 생성한 뒤 Google Authenticator에서 스캔하거나 수동 입력 키를 직접 입력해 주세요."
                                setupState={setupStatus}
                                setupData={setupData}
                                errorMessage={setupErrorMessage}
                                activationCode={activationCode}
                                onActivationCodeChange={setActivationCode}
                                onStartSetup={handleStartSetup}
                                onSubmit={handleEnableMfa}
                                isSubmitting={isWorking === 'enable'}
                                startButtonLabel="QR 코드 생성"
                                retryButtonLabel="다시 시도"
                                submitButtonLabel="인증 앱 등록 완료"
                                emptyStateMessage="QR 코드 생성 버튼을 눌러 OTP 등록을 시작해 주세요."
                            />
                        ) : null}

                        <MfaRecoveryCodesPanel
                            recoveryCodes={recoveryCodes}
                            title="백업 코드"
                            description="각 코드는 한 번만 사용할 수 있습니다. 분실에 대비해 별도로 저장해 주세요."
                            actions={
                                <div className="mfa-flow-actions">
                                    <Button
                                        fullWidth
                                        size="lg"
                                        onClick={handleContinue}
                                        disabled={isWorking === 'continue'}
                                    >
                                        {isWorking === 'continue' ? '이동 중...' : '서비스로 이동'}
                                    </Button>
                                </div>
                            }
                        />

                        {!recoveryCodes.length ? (
                            <div className="mfa-flow-footer">
                                <Button
                                    variant="ghost"
                                    type="button"
                                    onClick={handleDefer}
                                    disabled={Boolean(isWorking)}
                                >
                                    {isWorking === 'defer' ? '저장 중...' : '나중에 하기'}
                                </Button>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MfaSetupPage;
