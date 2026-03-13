import React, { useState } from 'react';
import { ArrowRight, Clock3, KeyRound, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import '../auth/auth-ui.css';
import { useAuth } from '../auth/useAuth';
import './MfaFlowPage.css';

const MfaIntroPage = () => {
    const navigate = useNavigate();
    const { deferMfaEnrollment, user } = useAuth();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    async function handleDefer() {
        setIsSubmitting(true);
        setErrorMessage('');

        try {
            await deferMfaEnrollment();
            navigate('/groups', { replace: true });
        } catch (error) {
            setErrorMessage(error.message || '선택을 저장하지 못했습니다. 다시 시도해 주세요.');
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="mfa-flow-shell">
            <div className="mfa-flow-container">
                <div className="auth-panel mfa-flow-panel">
                    <span className="auth-kicker">
                        <ShieldCheck size={16} />
                        보안 설정 권장
                    </span>
                    <h1 className="auth-title">Google OTP로 계정을 한 번 더 보호해 보세요</h1>
                    <p className="auth-description">
                        {user?.email || '이 계정'} 로그인까지 완료되었어요. 지금 2차 인증을 등록하거나,
                        나중에 내 정보 보안 설정에서 다시 등록할 수 있습니다.
                    </p>

                    {errorMessage ? <div className="auth-error-banner">{errorMessage}</div> : null}

                    <div className="mfa-intro-grid">
                        <Card className="mfa-intro-card" noShadow padding="lg">
                            <div className="mfa-intro-item">
                                <ShieldCheck size={20} />
                                <div>
                                    <h2>새 기기 로그인 보호</h2>
                                    <p>처음 보는 브라우저나 기기에서 로그인할 때 한 번 더 확인합니다.</p>
                                </div>
                            </div>
                            <div className="mfa-intro-item">
                                <KeyRound size={20} />
                                <div>
                                    <h2>백업 코드 제공</h2>
                                    <p>휴대폰을 사용할 수 없을 때를 대비해 백업 코드를 함께 발급합니다.</p>
                                </div>
                            </div>
                            <div className="mfa-intro-item">
                                <Clock3 size={20} />
                                <div>
                                    <h2>나중에 등록해도 괜찮아요</h2>
                                    <p>지금 건너뛰더라도 내 정보 페이지에서 언제든 직접 등록할 수 있습니다.</p>
                                </div>
                            </div>
                        </Card>

                        <Card className="mfa-intro-card mfa-intro-action-card" noShadow padding="lg">
                            <h2>어떻게 진행할까요?</h2>
                            <p>Google Authenticator 앱이 준비되어 있다면 1분 안에 설정을 시작할 수 있어요.</p>
                            <div className="mfa-flow-actions">
                                <Button
                                    fullWidth
                                    size="lg"
                                    onClick={() => navigate('/mfa/setup')}
                                    disabled={isSubmitting}
                                >
                                    지금 등록하기
                                    <ArrowRight size={18} />
                                </Button>
                                <Button
                                    fullWidth
                                    variant="outline"
                                    size="lg"
                                    onClick={handleDefer}
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting ? '저장 중...' : '나중에 하기'}
                                </Button>
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MfaIntroPage;
