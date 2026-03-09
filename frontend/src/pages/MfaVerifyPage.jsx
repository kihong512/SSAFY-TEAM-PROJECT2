import React, { useState } from 'react';
import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { mockAuthFixtures } from '../auth/authApi';
import '../auth/auth-ui.css';
import { useAuth } from '../auth/useAuth';

const providerLabelMap = {
    kakao: '카카오',
    google: '구글',
    naver: '네이버',
};

const MfaVerifyPage = () => {
    const navigate = useNavigate();
    const { devBypassEnabled, logout, mfaChallenge, verifyMfa } = useAuth();
    const [method, setMethod] = useState('otp');
    const [code, setCode] = useState('');
    const [rememberDevice, setRememberDevice] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const providerLabel = providerLabelMap[mfaChallenge?.provider] ?? '소셜';

    function handleCodeChange(event) {
        const nextValue = event.target.value;

        if (method === 'otp') {
            setCode(nextValue.replace(/\D/g, '').slice(0, 6));
            return;
        }

        setCode(nextValue.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setIsSubmitting(true);
        setErrorMessage('');

        try {
            await verifyMfa({
                code,
                rememberDevice,
                method,
            });
            navigate('/groups', { replace: true });
        } catch (error) {
            setErrorMessage(error.message || '인증에 실패했습니다. 다시 시도해 주세요.');
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleCancel() {
        try {
            await logout();
        } finally {
            navigate('/login', { replace: true });
        }
    }

    return (
        <div className="auth-shell">
            <div className="auth-panel">
                <span className="auth-kicker">
                    <ShieldCheck size={16} />
                    Google OTP 2차 인증
                </span>
                <h1 className="auth-title">한 번 더 인증이 필요합니다</h1>
                <p className="auth-description">
                    {providerLabel} 로그인은 완료되었습니다. Google Authenticator 앱의 코드를 입력해
                    로그인 절차를 마무리하세요.
                </p>
                <div className="auth-provider-label">
                    <LockKeyhole size={16} />
                    현재 로그인 공급자: {providerLabel}
                </div>

                {devBypassEnabled && (
                    <div className="auth-dev-banner">
                        개발용 OTP 코드는 <strong>{mockAuthFixtures.otpCode}</strong> 입니다.
                    </div>
                )}

                {errorMessage && <div className="auth-error-banner">{errorMessage}</div>}

                <form className="auth-form" onSubmit={handleSubmit}>
                    <div className="auth-segmented-control" role="tablist" aria-label="2차 인증 방식">
                        <button
                            type="button"
                            className={`auth-segmented-button ${method === 'otp' ? 'active' : ''}`}
                            onClick={() => {
                                setMethod('otp');
                                setCode('');
                                setErrorMessage('');
                            }}
                        >
                            OTP 코드
                        </button>
                        <button
                            type="button"
                            className={`auth-segmented-button ${method === 'backup' ? 'active' : ''}`}
                            onClick={() => {
                                setMethod('backup');
                                setCode('');
                                setErrorMessage('');
                            }}
                        >
                            백업코드
                        </button>
                    </div>

                    <div className="auth-input-group">
                        <label className="auth-label" htmlFor="mfa-code-input">
                            {method === 'otp' ? '6자리 인증번호' : '백업코드'}
                        </label>
                        <input
                            id="mfa-code-input"
                            className={`auth-text-input ${method === 'otp' ? 'auth-code-input' : ''}`}
                            value={code}
                            onChange={handleCodeChange}
                            inputMode={method === 'otp' ? 'numeric' : 'text'}
                            autoComplete="one-time-code"
                            placeholder={method === 'otp' ? '123456' : 'TTMO-ABCD-EFGH'}
                        />
                        <p className="auth-help-text">
                            {method === 'otp'
                                ? '앱에 표시된 6자리 인증번호를 입력하세요.'
                                : '활성화 시 저장한 백업코드 하나를 입력하세요. 사용한 백업코드는 다시 쓸 수 없습니다.'}
                        </p>
                    </div>

                    <label className="auth-checkbox-row">
                        <input
                            type="checkbox"
                            checked={rememberDevice}
                            onChange={(event) => setRememberDevice(event.target.checked)}
                        />
                        <span>이 브라우저를 30일 동안 신뢰 기기로 기억합니다.</span>
                    </label>

                    <Button fullWidth size="lg" type="submit" disabled={isSubmitting || !code.trim()}>
                        {isSubmitting ? '인증 중...' : '인증 완료'}
                    </Button>
                    <Button
                        fullWidth
                        variant="ghost"
                        type="button"
                        onClick={handleCancel}
                        disabled={isSubmitting}
                    >
                        로그인 취소
                    </Button>
                </form>
            </div>
        </div>
    );
};

export default MfaVerifyPage;
